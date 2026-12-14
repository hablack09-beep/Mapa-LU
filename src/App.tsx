import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  deleteSubmittedMapAsAdmin,
  fetchSubmittedMaps,
  insertSubmittedMap,
  verifyAdminPasswordOnServer,
} from './lib/supabase.ts';
import {
  applyDeltaToMap,
  buildExportJson,
  computeBorderWrapDelta,
  countMapLimits,
  makeKey,
  mapToTiles,
  normalizeRect,
  tilesToMap,
  triggerJsonDownload,
  type CellDelta,
  type SelectionRect,
} from './lib/mapEngine.ts';
import {
  computeBounds,
  MAX_BOXES,
  MAX_GEMS,
  MAX_GOALS,
  MAX_STARTS,
  type CubeType,
  type EditorToolId,
  type PaintMode,
  type SubmittedMapRecord,
  type TileEntry,
} from './types/map.ts';
import { TopBar, type AppView } from './components/TopBar.tsx';
import { ToolSidebar } from './components/ToolSidebar.tsx';
import { EditorToolbar } from './components/EditorToolbar.tsx';
import { MapCanvas } from './components/MapCanvas.tsx';
import { MapSubmissionPanel } from './components/MapSubmissionPanel.tsx';
import { ConfirmClearModal } from './components/ConfirmClearModal.tsx';
import { MapGallery } from './components/MapGallery.tsx';

const ZOOM_STEPS = [8, 10, 12, 14, 16, 20, 24, 28, 32, 40, 48, 56, 64] as const;
const DEFAULT_ZOOM_INDEX = 7; // 28px = 100%
const DRAFT_STORAGE_KEY = 'pixelforge_2d_draft_v1';

interface ToastState {
  message: string;
  kind: 'info' | 'warning' | 'error';
}

function loadInitialDraft(): {
  cells: Map<string, CubeType>;
  creatorName: string;
  mapName: string;
  mapNumber: string;
} {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) {
      return {
        cells: new Map(),
        creatorName: '',
        mapName: '',
        mapNumber: '1',
      };
    }
    const parsed = JSON.parse(raw) as {
      tiles?: TileEntry[];
      creatorName?: string;
      mapName?: string;
      mapNumber?: string;
    };
    return {
      cells: Array.isArray(parsed.tiles) ? tilesToMap(parsed.tiles) : new Map(),
      creatorName: typeof parsed.creatorName === 'string' ? parsed.creatorName : '',
      mapName: typeof parsed.mapName === 'string' ? parsed.mapName : '',
      mapNumber: typeof parsed.mapNumber === 'string' ? parsed.mapNumber : '1',
    };
  } catch {
    return {
      cells: new Map(),
      creatorName: '',
      mapName: '',
      mapNumber: '1',
    };
  }
}

export default function App() {
  const initialDraft = useMemo(() => loadInitialDraft(), []);

  // Navigation
  const [activeView, setActiveView] = useState<AppView>('editor');

  // Admin session token held strictly in React state memory
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const isAdmin = adminToken !== null;

  // Editor state
  const [cells, setCells] = useState<Map<string, CubeType>>(initialDraft.cells);
  const [undoStack, setUndoStack] = useState<CellDelta[][]>([]);
  const [redoStack, setRedoStack] = useState<CellDelta[][]>([]);
  const [activeTool, setActiveTool] = useState<EditorToolId>('solid');
  const [paintMode, setPaintMode] = useState<PaintMode>('brush');
  const [isPanningMode, setIsPanningMode] = useState(false);
  const [zoomIndex, setZoomIndex] = useState<number>(DEFAULT_ZOOM_INDEX);
  const [camX, setCamX] = useState<number>(0);
  const [camY, setCamY] = useState<number>(0);
  const [selection, setSelection] = useState<SelectionRect | null>(null);
  const [clipboard, setClipboard] = useState<TileEntry[] | null>(null);
  const [isPasteMode, setIsPasteMode] = useState(false);
  const [clearModalOpen, setClearModalOpen] = useState(false);

  // Submission form state
  const [creatorName, setCreatorName] = useState(initialDraft.creatorName);
  const [mapName, setMapName] = useState(initialDraft.mapName);
  const [mapNumber, setMapNumber] = useState(initialDraft.mapNumber);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccessMessage, setSubmitSuccessMessage] = useState<string | null>(null);

  // Gallery state
  const [submittedMaps, setSubmittedMaps] = useState<SubmittedMapRecord[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [galleryError, setGalleryError] = useState<string | null>(null);

  // Non-intrusive notification banner
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback(
    (message: string, kind: 'info' | 'warning' | 'error' = 'info') => {
      setToast({ message, kind });
    },
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Persist local draft safely
  useEffect(() => {
    try {
      const tiles = mapToTiles(cells);
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ tiles, creatorName, mapName, mapNumber }),
      );
    } catch {
      // Ignore quota errors on very large drafts
    }
  }, [cells, creatorName, mapName, mapNumber]);

  const {
    gems: gemCount,
    boxes: boxCount,
    starts: startCount,
    goals: goalCount,
  } = useMemo(() => countMapLimits(cells), [cells]);

  const tilesArray = useMemo(() => mapToTiles(cells), [cells]);
  const mapBounds = useMemo(() => computeBounds(tilesArray), [tilesArray]);

  const loadGalleryMaps = useCallback(async () => {
    setGalleryLoading(true);
    setGalleryError(null);
    try {
      const rows = await fetchSubmittedMaps();
      setSubmittedMaps(rows);
    } catch (err: unknown) {
      setGalleryError(
        err instanceof Error ? err.message : 'No s’han pogut carregar els mapes.',
      );
    } finally {
      setGalleryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeView === 'gallery') {
      loadGalleryMaps();
    }
  }, [activeView, loadGalleryMaps]);

  const commitDelta = useCallback((delta: CellDelta[]) => {
    if (delta.length === 0) return;
    setCells((prev) => applyDeltaToMap(prev, delta, 'forward'));
    setUndoStack((prev) => {
      const next = [...prev, delta];
      return next.length > 200 ? next.slice(next.length - 200) : next;
    });
    setRedoStack([]);
    setSubmitSuccessMessage(null);
    setSubmitError(null);
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setCells((cur) => applyDeltaToMap(cur, last, 'backward'));
      setRedoStack((r) => [...r, last]);
      return prev.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setCells((cur) => applyDeltaToMap(cur, last, 'forward'));
      setUndoStack((u) => [...u, last]);
      return prev.slice(0, -1);
    });
  }, []);

  const handleWrapBorder = useCallback(() => {
    const result = computeBorderWrapDelta(cells);
    if (result.error) {
      showToast(result.error, 'warning');
      return;
    }
    if (result.delta.length === 0) {
      showToast('El mapa ja està rodejat per la frontera delimitadora.', 'info');
      return;
    }
    commitDelta(result.delta);
    showToast('Frontera delimitadora aplicada al voltant del mapa.', 'info');
  }, [cells, commitDelta, showToast]);

  const handleClearAllConfirmed = useCallback(() => {
    setClearModalOpen(false);
    if (cells.size === 0) return;
    const delta: CellDelta[] = mapToTiles(cells).map((t) => ({
      x: t.x,
      y: t.y,
      prev: t.type,
      next: null,
    }));
    commitDelta(delta);
    setSelection(null);
    setIsPasteMode(false);
    showToast('S’ha esborrat tot el mapa.', 'info');
  }, [cells, commitDelta, showToast]);

  const handleCopySelection = useCallback(() => {
    if (!selection) return;
    const norm = normalizeRect(selection);
    const copied: TileEntry[] = [];
    for (let y = norm.minY; y <= norm.maxY; y++) {
      for (let x = norm.minX; x <= norm.maxX; x++) {
        const type = cells.get(makeKey(x, y));
        if (type) {
          copied.push({
            x: x - norm.minX,
            y: y - norm.minY,
            type,
          });
        }
      }
    }
    if (copied.length === 0) {
      showToast('L’àrea seleccionada està buida.', 'warning');
      return;
    }
    setClipboard(copied);
    showToast(
      `Copiats ${copied.length} blocs. Prem «Enganxar» o Ctrl+V per col·locar-los.`,
      'info',
    );
  }, [cells, selection, showToast]);

  const handleStartPaste = useCallback(() => {
    if (!clipboard || clipboard.length === 0) return;
    setIsPanningMode(false);
    setIsPasteMode(true);
    showToast('Clica al mapa per enganxar els blocs copiats (Esc per cancel·lar).', 'info');
  }, [clipboard, showToast]);

  const handleDeleteSelection = useCallback(() => {
    if (!selection) return;
    const norm = normalizeRect(selection);
    const delta: CellDelta[] = [];
    for (let y = norm.minY; y <= norm.maxY; y++) {
      for (let x = norm.minX; x <= norm.maxX; x++) {
        const prev = cells.get(makeKey(x, y));
        if (prev) {
          delta.push({ x, y, prev, next: null });
        }
      }
    }
    if (delta.length > 0) {
      commitDelta(delta);
    }
  }, [cells, commitDelta, selection]);

  const handleZoomStep = useCallback((dir: 1 | -1) => {
    setZoomIndex((idx) => {
      const next = idx + dir;
      if (next < 0) return 0;
      if (next >= ZOOM_STEPS.length) return ZOOM_STEPS.length - 1;
      return next;
    });
  }, []);

  const handleResetView = useCallback(() => {
    setZoomIndex(DEFAULT_ZOOM_INDEX);
    if (tilesArray.length > 0) {
      setCamX(Math.round((mapBounds.minX + mapBounds.maxX) / 2));
      setCamY(Math.round((mapBounds.minY + mapBounds.maxY) / 2));
    } else {
      setCamX(0);
      setCamY(0);
    }
  }, [mapBounds.maxX, mapBounds.maxY, mapBounds.minX, mapBounds.minY, tilesArray.length]);

  // Global keyboard shortcuts for fast level design
  useEffect(() => {
    if (activeView !== 'editor') return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      const isMod = e.ctrlKey || e.metaKey;

      if (isMod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (isMod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (isMod && e.key.toLowerCase() === 'c') {
        if (selection) {
          e.preventDefault();
          handleCopySelection();
        }
        return;
      }
      if (isMod && e.key.toLowerCase() === 'v') {
        if (clipboard && clipboard.length > 0) {
          e.preventDefault();
          handleStartPaste();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (isPasteMode) {
          setIsPasteMode(false);
        } else if (selection) {
          setSelection(null);
        }
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selection) {
        e.preventDefault();
        handleDeleteSelection();
        return;
      }

      if (isMod) return;

      const k = e.key.toLowerCase();
      if (k === 'v') {
        setActiveTool('select');
        setIsPanningMode(false);
      } else if (k === 'e') {
        setActiveTool('eraser');
        setIsPanningMode(false);
      } else if (k === 'b') {
        setPaintMode('brush');
        setIsPanningMode(false);
      } else if (k === 'g') {
        setPaintMode('fill');
        setIsPanningMode(false);
      } else if (k === 'i') {
        setActiveTool('start');
        setIsPanningMode(false);
      } else if (k === 'f') {
        setActiveTool('border');
        setIsPanningMode(false);
      } else if (k === '1') {
        setActiveTool('solid');
        setIsPanningMode(false);
      } else if (k === '2') {
        setActiveTool('void');
        setIsPanningMode(false);
      } else if (k === '3') {
        setActiveTool('bounce');
        setIsPanningMode(false);
      } else if (k === '4') {
        setActiveTool('spikes');
        setIsPanningMode(false);
      } else if (k === '5') {
        setActiveTool('gem');
        setIsPanningMode(false);
      } else if (k === '6') {
        setActiveTool('goal');
        setIsPanningMode(false);
      } else if (k === '7') {
        setActiveTool('box');
        setIsPanningMode(false);
      } else if (k === '8') {
        setActiveTool('turbo');
        setIsPanningMode(false);
      } else if (k === '9') {
        setActiveTool('speed_x1');
        setIsPanningMode(false);
      } else if (k === '0') {
        setActiveTool('gravity');
        setIsPanningMode(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeView,
    clipboard,
    handleCopySelection,
    handleDeleteSelection,
    handleRedo,
    handleStartPaste,
    handleUndo,
    isPasteMode,
    selection,
  ]);

  const handleSubmitMap = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccessMessage(null);

    const trimmedCreator = creatorName.trim();
    const trimmedMap = mapName.trim();
    const parsedNum = Number(mapNumber);

    if (!trimmedCreator) {
      setSubmitError('Introdueix el nom del creador.');
      return;
    }
    if (!trimmedMap) {
      setSubmitError('Introdueix el nom del mapa.');
      return;
    }
    if (!Number.isInteger(parsedNum) || parsedNum < 1) {
      setSubmitError('El número del mapa ha de ser un enter positiu.');
      return;
    }
    if (tilesArray.length === 0) {
      setSubmitError('El mapa està buit. Pinta alguns cubs abans d’enviar-lo.');
      return;
    }
    if (startCount !== MAX_STARTS) {
      setSubmitError(
        `Cal col·locar exactament ${MAX_STARTS} punt d’inici turquesa abans d’enviar.`,
      );
      return;
    }
    if (goalCount !== MAX_GOALS) {
      setSubmitError(
        `Cal col·locar exactament ${MAX_GOALS} porta final groga abans d’enviar.`,
      );
      return;
    }
    if (gemCount > MAX_GEMS) {
      setSubmitError(`S’ha superat el màxim de ${MAX_GEMS} gemmes verdes.`);
      return;
    }
    if (boxCount > MAX_BOXES) {
      setSubmitError(`S’ha superat el màxim de ${MAX_BOXES} caixes taronges.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const saved = await insertSubmittedMap({
        creador: trimmedCreator,
        nomMapa: trimmedMap,
        numeroMapa: parsedNum,
        tiles: tilesArray,
      });

      setSubmitSuccessMessage(
        `Mapa #${saved.numero_mapa} «${saved.nom_mapa}» enviat correctament.`,
      );
      setSubmittedMaps((prev) => [saved, ...prev]);
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : 'No s’ha pogut enviar el mapa.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExportLocalJson = () => {
    if (tilesArray.length === 0) return;
    const json = buildExportJson({
      creatorName: creatorName.trim() || 'Sense nom',
      mapName: mapName.trim() || 'Mapa sense nom',
      mapNumber:
        Number.isInteger(Number(mapNumber)) && Number(mapNumber) >= 1
          ? Number(mapNumber)
          : 1,
      tiles: tilesArray,
    });
    triggerJsonDownload(json);
    showToast('Fitxer JSON exportat localment.', 'info');
  };

  const handleOpenMapInEditor = (map: SubmittedMapRecord) => {
    const tiles = map.dades_mapa?.tiles ?? [];
    const bounds = map.dades_mapa?.bounds ?? computeBounds(tiles);
    setCells(tilesToMap(tiles));
    setUndoStack([]);
    setRedoStack([]);
    setSelection(null);
    setIsPasteMode(false);
    setCreatorName(map.creador);
    setMapName(map.nom_mapa);
    setMapNumber(String(map.numero_mapa));
    setCamX(Math.round((bounds.minX + bounds.maxX) / 2));
    setCamY(Math.round((bounds.minY + bounds.maxY) / 2));
    setSubmitError(null);
    setSubmitSuccessMessage(null);
    setActiveView('editor');
    showToast(`Carregat el mapa #${map.numero_mapa} «${map.nom_mapa}» a l’editor.`, 'info');
  };

  const handleAdminLogin = async (password: string) => {
    const token = await verifyAdminPasswordOnServer(password);
    setAdminToken(token);
    showToast('Mode Admin activat.', 'info');
  };

  const handleAdminLogout = () => {
    setAdminToken(null);
    showToast('Has sortit del mode Admin.', 'info');
  };

  const handleDeleteMap = async (id: number) => {
    if (!adminToken) {
      showToast('Cal activar el mode Admin per esborrar mapes.', 'error');
      return;
    }
    try {
      await deleteSubmittedMapAsAdmin(id, adminToken);
      setSubmittedMaps((prev) => prev.filter((m) => m.id !== id));
      showToast('Mapa esborrat definitivament.', 'info');
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'No s’ha pogut esborrar el mapa.';
      showToast(msg, 'error');
      throw err;
    }
  };

  const handleSelectTool = (tool: EditorToolId) => {
    setActiveTool(tool);
    setIsPanningMode(false);
    setIsPasteMode(false);
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#0D1117] text-[#E6EDF3]">
      <TopBar
        activeView={activeView}
        onChangeView={setActiveView}
        hasTiles={tilesArray.length > 0}
        onExportLocalJson={handleExportLocalJson}
      />

      {toast && (
        <div
          role="status"
          className={`fixed top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-md border text-xs font-medium shadow-lg ${
            toast.kind === 'error'
              ? 'bg-[#2A1315] border-red-500/40 text-red-200'
              : toast.kind === 'warning'
                ? 'bg-[#2B200B] border-amber-500/40 text-amber-200'
                : 'bg-[#131924] border-white/15 text-[#E6EDF3]'
          }`}
        >
          {toast.message}
        </div>
      )}

      {activeView === 'editor' ? (
        <div className="flex-1 min-h-0 flex flex-col">
          <EditorToolbar
            paintMode={paintMode}
            onChangePaintMode={setPaintMode}
            isPanningMode={isPanningMode}
            onTogglePanMode={() => setIsPanningMode((v) => !v)}
            canUndo={undoStack.length > 0}
            canRedo={redoStack.length > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            zoomCellSize={ZOOM_STEPS[zoomIndex]}
            onZoomIn={() => handleZoomStep(1)}
            onZoomOut={() => handleZoomStep(-1)}
            onResetView={handleResetView}
            onWrapBorder={handleWrapBorder}
            onRequestClearAll={() => setClearModalOpen(true)}
            hasTiles={cells.size > 0}
            gemCount={gemCount}
            boxCount={boxCount}
            hasSelection={selection !== null}
            hasClipboard={clipboard !== null && clipboard.length > 0}
            isPasteMode={isPasteMode}
            onCopySelection={handleCopySelection}
            onStartPaste={handleStartPaste}
            onDeleteSelection={handleDeleteSelection}
            onClearSelection={() => setSelection(null)}
          />

          <div className="flex-1 min-h-0 flex overflow-hidden">
            <ToolSidebar
              activeTool={activeTool}
              onSelectTool={handleSelectTool}
              gemCount={gemCount}
              boxCount={boxCount}
              startCount={startCount}
              goalCount={goalCount}
            />

            <MapCanvas
              cells={cells}
              activeTool={activeTool}
              paintMode={paintMode}
              isPanningMode={isPanningMode}
              cellSize={ZOOM_STEPS[zoomIndex]}
              camX={camX}
              camY={camY}
              gemCount={gemCount}
              boxCount={boxCount}
              startCount={startCount}
              goalCount={goalCount}
              selection={selection}
              clipboard={clipboard}
              isPasteMode={isPasteMode}
              onChangeCamera={(nx, ny) => {
                setCamX(nx);
                setCamY(ny);
              }}
              onChangeZoomStep={handleZoomStep}
              onCommitDelta={commitDelta}
              onSelectionChange={setSelection}
              onExitPasteMode={() => setIsPasteMode(false)}
              onNotify={showToast}
            />

            <MapSubmissionPanel
              creatorName={creatorName}
              mapName={mapName}
              mapNumber={mapNumber}
              onChangeCreatorName={setCreatorName}
              onChangeMapName={setMapName}
              onChangeMapNumber={setMapNumber}
              tileCount={tilesArray.length}
              gemCount={gemCount}
              boxCount={boxCount}
              startCount={startCount}
              goalCount={goalCount}
              bounds={mapBounds}
              isSubmitting={isSubmitting}
              submitError={submitError}
              submitSuccessMessage={submitSuccessMessage}
              onSubmit={handleSubmitMap}
              onExportLocalJson={handleExportLocalJson}
              onGoToGallery={() => setActiveView('gallery')}
            />
          </div>
        </div>
      ) : (
        <MapGallery
          maps={submittedMaps}
          loading={galleryLoading}
          error={galleryError}
          isAdmin={isAdmin}
          onAdminLogin={handleAdminLogin}
          onAdminLogout={handleAdminLogout}
          onRefresh={loadGalleryMaps}
          onOpenInEditor={handleOpenMapInEditor}
          onDeleteMap={handleDeleteMap}
          onGoToEditor={() => setActiveView('editor')}
        />
      )}

      <ConfirmClearModal
        open={clearModalOpen}
        tileCount={cells.size}
        onCancel={() => setClearModalOpen(false)}
        onConfirm={handleClearAllConfirmed}
      />
    </div>
  );
}

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import {
  CUBE_DEFINITIONS,
  MAX_BOXES,
  MAX_GEMS,
  MAX_GOALS,
  MAX_STARTS,
  type CubeType,
  type EditorToolId,
  type PaintMode,
  type TileEntry,
} from '../types/map.ts';
import {
  computeFloodFillDelta,
  drawCubeOnCanvas,
  getLineCoords,
  makeKey,
  normalizeRect,
  parseKey,
  type CellDelta,
  type SelectionRect,
} from '../lib/mapEngine.ts';

interface MapCanvasProps {
  cells: Map<string, CubeType>;
  activeTool: EditorToolId;
  paintMode: PaintMode;
  isPanningMode: boolean;
  cellSize: number;
  camX: number;
  camY: number;
  gemCount: number;
  boxCount: number;
  startCount: number;
  goalCount: number;
  selection: SelectionRect | null;
  clipboard: TileEntry[] | null;
  isPasteMode: boolean;
  onChangeCamera: (camX: number, camY: number) => void;
  onChangeZoomStep: (direction: 1 | -1) => void;
  onCommitDelta: (delta: CellDelta[]) => void;
  onSelectionChange: (rect: SelectionRect | null) => void;
  onExitPasteMode: () => void;
  onNotify: (message: string, kind?: 'info' | 'warning' | 'error') => void;
}

export const MapCanvas: React.FC<MapCanvasProps> = ({
  cells,
  activeTool,
  paintMode,
  isPanningMode,
  cellSize,
  camX,
  camY,
  gemCount,
  boxCount,
  startCount,
  goalCount,
  selection,
  clipboard,
  isPasteMode,
  onChangeCamera,
  onChangeZoomStep,
  onCommitDelta,
  onSelectionChange,
  onExitPasteMode,
  onNotify,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [viewportSize, setViewportSize] = useState({ width: 800, height: 600 });
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null);
  const [spacePressed, setSpacePressed] = useState(false);

  // Live stroke preview state (used during continuous drag painting before pointerup)
  const strokeMapRef = useRef<Map<string, CellDelta>>(new Map());
  const [strokeRevision, setStrokeRevision] = useState(0);

  // Interaction refs
  const interactionRef = useRef<
    | { kind: 'idle' }
    | {
        kind: 'pan';
        startScreenX: number;
        startScreenY: number;
        startCamX: number;
        startCamY: number;
      }
    | {
        kind: 'paint';
        lastCellX: number;
        lastCellY: number;
        runningGems: number;
        runningBoxes: number;
        runningStarts: number;
        runningGoals: number;
        warnedGem: boolean;
        warnedBox: boolean;
        warnedStart: boolean;
        warnedGoal: boolean;
      }
    | {
        kind: 'select_drag';
        anchorX: number;
        anchorY: number;
      }
    | {
        kind: 'move_selection';
        startCellX: number;
        startCellY: number;
        curOffsetX: number;
        curOffsetY: number;
        sourceRect: { minX: number; maxX: number; minY: number; maxY: number };
        movingTiles: TileEntry[];
      }
  >({ kind: 'idle' });

  const [moveOffsetPreview, setMoveOffsetPreview] = useState<{
    dx: number;
    dy: number;
    tiles: TileEntry[];
    sourceRect: { minX: number; maxX: number; minY: number; maxY: number };
  } | null>(null);

  // Track container dimensions
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(200, Math.floor(entry.contentRect.width));
        const h = Math.max(200, Math.floor(entry.contentRect.height));
        setViewportSize({ width: w, height: h });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Track Spacebar for temporary pan mode
  useEffect(() => {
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
      if (e.code === 'Space') {
        e.preventDefault();
        setSpacePressed(true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onChangeCamera(camX - 3, camY);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onChangeCamera(camX + 3, camY);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        onChangeCamera(camX, camY - 3);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        onChangeCamera(camX, camY + 3);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpacePressed(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [camX, camY, onChangeCamera]);

  const screenToCell = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const worldX = (sx - viewportSize.width / 2) / cellSize + camX;
      const worldY = (sy - viewportSize.height / 2) / cellSize + camY;
      return {
        x: Math.floor(worldX),
        y: Math.floor(worldY),
      };
    },
    [camX, camY, cellSize, viewportSize.height, viewportSize.width],
  );

  // Render canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const width = viewportSize.width;
    const height = viewportSize.height;

    if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Neutral calibrated grid background so black/gray/blue cubes are unmistakable
    ctx.fillStyle = '#1B2332';
    ctx.fillRect(0, 0, width, height);

    const originScreenX = Math.round(width / 2 - camX * cellSize);
    const originScreenY = Math.round(height / 2 - camY * cellSize);

    const minCol = Math.floor(-originScreenX / cellSize) - 1;
    const maxCol = Math.ceil((width - originScreenX) / cellSize) + 1;
    const minRow = Math.floor(-originScreenY / cellSize) - 1;
    const maxRow = Math.ceil((height - originScreenY) / cellSize) + 1;

    // 2. Grid lines (uniform cube size guaranteed by integer cellSize)
    if (cellSize >= 10) {
      ctx.strokeStyle = '#273347';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let col = minCol; col <= maxCol; col++) {
        const px = originScreenX + col * cellSize + 0.5;
        ctx.moveTo(px, 0);
        ctx.lineTo(px, height);
      }
      for (let row = minRow; row <= maxRow; row++) {
        const py = originScreenY + row * cellSize + 0.5;
        ctx.moveTo(0, py);
        ctx.lineTo(width, py);
      }
      ctx.stroke();
    }

    // Subtle origin axis lines (x = 0, y = 0)
    ctx.strokeStyle = '#3B4C6B';
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (originScreenX >= 0 && originScreenX <= width) {
      ctx.moveTo(originScreenX + 0.5, 0);
      ctx.lineTo(originScreenX + 0.5, height);
    }
    if (originScreenY >= 0 && originScreenY <= height) {
      ctx.moveTo(0, originScreenY + 0.5);
      ctx.lineTo(width, originScreenY + 0.5);
    }
    ctx.stroke();

    // 3. Draw committed visible cells (skipping cells being moved in moveOffsetPreview)
    const movingSourceKeys = new Set<string>();
    if (moveOffsetPreview) {
      for (const t of moveOffsetPreview.tiles) {
        movingSourceKeys.add(makeKey(t.x, t.y));
      }
    }

    for (const [key, type] of cells.entries()) {
      if (movingSourceKeys.has(key)) continue;
      if (strokeMapRef.current.has(key)) continue;
      const { x, y } = parseKey(key);
      if (x < minCol || x > maxCol || y < minRow || y > maxRow) continue;
      const sx = originScreenX + x * cellSize;
      const sy = originScreenY + y * cellSize;
      drawCubeOnCanvas(ctx, sx, sy, cellSize, type);
    }

    // 4. Draw live brush stroke preview
    for (const delta of strokeMapRef.current.values()) {
      if (delta.next === null) continue;
      if (
        delta.x < minCol ||
        delta.x > maxCol ||
        delta.y < minRow ||
        delta.y > maxRow
      ) {
        continue;
      }
      const sx = originScreenX + delta.x * cellSize;
      const sy = originScreenY + delta.y * cellSize;
      drawCubeOnCanvas(ctx, sx, sy, cellSize, delta.next);
    }

    // 5. Draw moving selection ghost blocks
    if (moveOffsetPreview) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      for (const t of moveOffsetPreview.tiles) {
        const nx = t.x + moveOffsetPreview.dx;
        const ny = t.y + moveOffsetPreview.dy;
        const sx = originScreenX + nx * cellSize;
        const sy = originScreenY + ny * cellSize;
        drawCubeOnCanvas(ctx, sx, sy, cellSize, t.type);
      }
      ctx.restore();
    }

    // 6. Draw paste ghost preview
    if (isPasteMode && clipboard && clipboard.length > 0 && hoverCell) {
      ctx.save();
      ctx.globalAlpha = 0.7;
      for (const t of clipboard) {
        const nx = hoverCell.x + t.x;
        const ny = hoverCell.y + t.y;
        const sx = originScreenX + nx * cellSize;
        const sy = originScreenY + ny * cellSize;
        drawCubeOnCanvas(ctx, sx, sy, cellSize, t.type);
      }
      ctx.restore();
    }

    // 7. Draw selection rectangle
    if (selection) {
      const norm = normalizeRect(selection);
      const dx = moveOffsetPreview ? moveOffsetPreview.dx : 0;
      const dy = moveOffsetPreview ? moveOffsetPreview.dy : 0;
      const rx = originScreenX + (norm.minX + dx) * cellSize;
      const ry = originScreenY + (norm.minY + dy) * cellSize;
      const rw = norm.width * cellSize;
      const rh = norm.height * cellSize;

      ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 3]);
      ctx.strokeRect(rx + 1, ry + 1, Math.max(0, rw - 2), Math.max(0, rh - 2));
      ctx.setLineDash([]);
    }

    // 8. Draw hover cell highlight
    if (hoverCell && !isPanningMode && !spacePressed && !isPasteMode) {
      const hx = originScreenX + hoverCell.x * cellSize;
      const hy = originScreenY + hoverCell.y * cellSize;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hx + 0.75, hy + 0.75, cellSize - 1.5, cellSize - 1.5);
    }

    ctx.restore();
  }, [
    camX,
    camY,
    cellSize,
    cells,
    clipboard,
    hoverCell,
    isPanningMode,
    isPasteMode,
    moveOffsetPreview,
    selection,
    spacePressed,
    strokeRevision,
    viewportSize,
  ]);

  const applyBrushPoint = useCallback(
    (x: number, y: number) => {
      const state = interactionRef.current;
      if (state.kind !== 'paint') return;
      const targetType: CubeType | null =
        activeTool === 'eraser'
          ? null
          : activeTool !== 'select'
            ? activeTool
            : null;
      if (activeTool === 'select') return;

      const key = makeKey(x, y);
      if (strokeMapRef.current.has(key)) return;

      const prevVal = cells.get(key) ?? null;
      if (prevVal === targetType) return;

      let nextGems = state.runningGems;
      let nextBoxes = state.runningBoxes;
      let nextStarts = state.runningStarts;
      let nextGoals = state.runningGoals;

      if (prevVal === 'gem') nextGems--;
      if (prevVal === 'box') nextBoxes--;
      if (prevVal === 'start') nextStarts--;
      if (prevVal === 'goal') nextGoals--;
      if (targetType === 'gem') nextGems++;
      if (targetType === 'box') nextBoxes++;
      if (targetType === 'start') nextStarts++;
      if (targetType === 'goal') nextGoals++;

      if (targetType === 'gem' && nextGems > MAX_GEMS) {
        if (!state.warnedGem) {
          state.warnedGem = true;
          onNotify(
            `Límit assolit: màxim ${MAX_GEMS} gemmes verdes per mapa.`,
            'warning',
          );
        }
        return;
      }

      if (targetType === 'box' && nextBoxes > MAX_BOXES) {
        if (!state.warnedBox) {
          state.warnedBox = true;
          onNotify(
            `Límit assolit: màxim ${MAX_BOXES} caixes taronges per mapa.`,
            'warning',
          );
        }
        return;
      }

      if (targetType === 'start' && nextStarts > MAX_STARTS) {
        if (!state.warnedStart) {
          state.warnedStart = true;
          onNotify(
            `Límit assolit: màxim ${MAX_STARTS} punt d'inici turquesa per mapa.`,
            'warning',
          );
        }
        return;
      }

      if (targetType === 'goal' && nextGoals > MAX_GOALS) {
        if (!state.warnedGoal) {
          state.warnedGoal = true;
          onNotify(
            `Límit assolit: màxim ${MAX_GOALS} porta final groga per mapa.`,
            'warning',
          );
        }
        return;
      }

      state.runningGems = nextGems;
      state.runningBoxes = nextBoxes;
      state.runningStarts = nextStarts;
      state.runningGoals = nextGoals;
      strokeMapRef.current.set(key, { x, y, prev: prevVal, next: targetType });
    },
    [activeTool, cells, onNotify],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);

    const cell = screenToCell(e.clientX, e.clientY);
    setHoverCell(cell);

    // Middle click, Right click, Space+click, or explicit Pan mode -> pan
    if (
      e.button === 1 ||
      e.button === 2 ||
      spacePressed ||
      isPanningMode
    ) {
      interactionRef.current = {
        kind: 'pan',
        startScreenX: e.clientX,
        startScreenY: e.clientY,
        startCamX: camX,
        startCamY: camY,
      };
      return;
    }

    if (e.button !== 0) return;

    // Paste mode active
    if (isPasteMode && clipboard && clipboard.length > 0) {
      const delta: CellDelta[] = [];
      let gemDiff = 0;
      let boxDiff = 0;
      let startDiff = 0;
      let goalDiff = 0;

      for (const item of clipboard) {
        const tx = cell.x + item.x;
        const ty = cell.y + item.y;
        const prev = cells.get(makeKey(tx, ty)) ?? null;
        if (prev === item.type) continue;
        if (prev === 'gem') gemDiff--;
        if (prev === 'box') boxDiff--;
        if (prev === 'start') startDiff--;
        if (prev === 'goal') goalDiff--;
        if (item.type === 'gem') gemDiff++;
        if (item.type === 'box') boxDiff++;
        if (item.type === 'start') startDiff++;
        if (item.type === 'goal') goalDiff++;
        delta.push({ x: tx, y: ty, prev, next: item.type });
      }

      if (gemCount + gemDiff > MAX_GEMS) {
        onNotify(
          `No es pot enganxar: superaria el límit de ${MAX_GEMS} gemmes.`,
          'error',
        );
        return;
      }
      if (boxCount + boxDiff > MAX_BOXES) {
        onNotify(
          `No es pot enganxar: superaria el límit de ${MAX_BOXES} caixes.`,
          'error',
        );
        return;
      }
      if (startCount + startDiff > MAX_STARTS) {
        onNotify(
          `No es pot enganxar: màxim ${MAX_STARTS} punt d'inici turquesa.`,
          'error',
        );
        return;
      }
      if (goalCount + goalDiff > MAX_GOALS) {
        onNotify(
          `No es pot enganxar: màxim ${MAX_GOALS} porta final groga.`,
          'error',
        );
        return;
      }

      if (delta.length > 0) {
        onCommitDelta(delta);
      }
      onExitPasteMode();
      return;
    }

    // Selection Tool
    if (activeTool === 'select') {
      if (selection) {
        const norm = normalizeRect(selection);
        const insideSelection =
          cell.x >= norm.minX &&
          cell.x <= norm.maxX &&
          cell.y >= norm.minY &&
          cell.y <= norm.maxY;

        if (insideSelection) {
          const movingTiles: TileEntry[] = [];
          for (let y = norm.minY; y <= norm.maxY; y++) {
            for (let x = norm.minX; x <= norm.maxX; x++) {
              const t = cells.get(makeKey(x, y));
              if (t) movingTiles.push({ x, y, type: t });
            }
          }
          if (movingTiles.length > 0) {
            interactionRef.current = {
              kind: 'move_selection',
              startCellX: cell.x,
              startCellY: cell.y,
              curOffsetX: 0,
              curOffsetY: 0,
              sourceRect: norm,
              movingTiles,
            };
            setMoveOffsetPreview({
              dx: 0,
              dy: 0,
              tiles: movingTiles,
              sourceRect: norm,
            });
            return;
          }
        }
      }

      interactionRef.current = {
        kind: 'select_drag',
        anchorX: cell.x,
        anchorY: cell.y,
      };
      onSelectionChange({ x1: cell.x, y1: cell.y, x2: cell.x, y2: cell.y });
      return;
    }

    // Flood Fill mode
    if (paintMode === 'fill') {
      const replacement: CubeType | null =
        activeTool === 'eraser' ? null : activeTool;

      const originScreenX = Math.round(viewportSize.width / 2 - camX * cellSize);
      const originScreenY = Math.round(viewportSize.height / 2 - camY * cellSize);
      const viewportBounds = {
        minX: Math.floor(-originScreenX / cellSize),
        maxX: Math.ceil((viewportSize.width - originScreenX) / cellSize),
        minY: Math.floor(-originScreenY / cellSize),
        maxY: Math.ceil((viewportSize.height - originScreenY) / cellSize),
      };

      const result = computeFloodFillDelta(
        cells,
        cell.x,
        cell.y,
        replacement,
        viewportBounds,
        gemCount,
        boxCount,
        startCount,
        goalCount,
      );

      if (result.error) {
        onNotify(result.error, 'warning');
        return;
      }
      if (result.delta.length > 0) {
        onCommitDelta(result.delta);
      }
      return;
    }

    // Brush / Eraser drag paint
    strokeMapRef.current.clear();
    interactionRef.current = {
      kind: 'paint',
      lastCellX: cell.x,
      lastCellY: cell.y,
      runningGems: gemCount,
      runningBoxes: boxCount,
      runningStarts: startCount,
      runningGoals: goalCount,
      warnedGem: false,
      warnedBox: false,
      warnedStart: false,
      warnedGoal: false,
    };
    applyBrushPoint(cell.x, cell.y);
    setStrokeRevision((v) => v + 1);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cell = screenToCell(e.clientX, e.clientY);
    setHoverCell(cell);

    const state = interactionRef.current;
    if (state.kind === 'idle') return;

    if (state.kind === 'pan') {
      const dx = (e.clientX - state.startScreenX) / cellSize;
      const dy = (e.clientY - state.startScreenY) / cellSize;
      onChangeCamera(state.startCamX - dx, state.startCamY - dy);
      return;
    }

    if (state.kind === 'select_drag') {
      onSelectionChange({
        x1: state.anchorX,
        y1: state.anchorY,
        x2: cell.x,
        y2: cell.y,
      });
      return;
    }

    if (state.kind === 'move_selection') {
      const dx = cell.x - state.startCellX;
      const dy = cell.y - state.startCellY;
      if (dx !== state.curOffsetX || dy !== state.curOffsetY) {
        state.curOffsetX = dx;
        state.curOffsetY = dy;
        setMoveOffsetPreview({
          dx,
          dy,
          tiles: state.movingTiles,
          sourceRect: state.sourceRect,
        });
      }
      return;
    }

    if (state.kind === 'paint') {
      const line = getLineCoords(state.lastCellX, state.lastCellY, cell.x, cell.y);
      for (const pt of line) {
        applyBrushPoint(pt.x, pt.y);
      }
      state.lastCellX = cell.x;
      state.lastCellY = cell.y;
      setStrokeRevision((v) => v + 1);
    }
  };

  const finishInteraction = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }

    const state = interactionRef.current;
    interactionRef.current = { kind: 'idle' };

    if (state.kind === 'paint') {
      const delta = Array.from(strokeMapRef.current.values());
      strokeMapRef.current.clear();
      setStrokeRevision((v) => v + 1);
      if (delta.length > 0) {
        onCommitDelta(delta);
      }
      return;
    }

    if (state.kind === 'move_selection') {
      const dx = state.curOffsetX;
      const dy = state.curOffsetY;
      setMoveOffsetPreview(null);

      if (dx !== 0 || dy !== 0) {
        // Compute atomic delta: clear old positions (unless also destination), write new positions
        const finalMap = new Map<string, CubeType | null>();
        const sourceKeys = new Set<string>();

        for (const t of state.movingTiles) {
          const sk = makeKey(t.x, t.y);
          sourceKeys.add(sk);
          finalMap.set(sk, null);
        }

        for (const t of state.movingTiles) {
          const dk = makeKey(t.x + dx, t.y + dy);
          finalMap.set(dk, t.type);
        }

        const delta: CellDelta[] = [];
        for (const [key, nextVal] of finalMap.entries()) {
          const { x, y } = parseKey(key);
          const prevVal = cells.get(key) ?? null;
          if (prevVal !== nextVal) {
            delta.push({ x, y, prev: prevVal, next: nextVal });
          }
        }

        if (delta.length > 0) {
          onCommitDelta(delta);
        }

        onSelectionChange({
          x1: state.sourceRect.minX + dx,
          y1: state.sourceRect.minY + dy,
          x2: state.sourceRect.maxX + dx,
          y2: state.sourceRect.maxY + dy,
        });
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (e.shiftKey) {
      onChangeCamera(camX + e.deltaY / cellSize, camY);
      return;
    }
    if (e.deltaY < 0) {
      onChangeZoomStep(1);
    } else if (e.deltaY > 0) {
      onChangeZoomStep(-1);
    }
  };

  const hoveredType = hoverCell ? cells.get(makeKey(hoverCell.x, hoverCell.y)) : undefined;
  const selectionNorm = selection ? normalizeRect(selection) : null;
  const inspectedSingleCell =
    selectionNorm && selectionNorm.width === 1 && selectionNorm.height === 1
      ? {
          x: selectionNorm.minX,
          y: selectionNorm.minY,
          type: cells.get(makeKey(selectionNorm.minX, selectionNorm.minY)),
        }
      : null;

  const cursorClass =
    spacePressed || isPanningMode
      ? 'cursor-grab active:cursor-grabbing'
      : activeTool === 'select'
        ? 'cursor-default'
        : 'cursor-crosshair';

  return (
    <div
      ref={containerRef}
      className="relative flex-1 min-w-0 min-h-0 overflow-hidden bg-[#1B2332] select-none"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishInteraction}
        onPointerCancel={finishInteraction}
        onPointerLeave={() => setHoverCell(null)}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
        className={`w-full h-full block touch-none ${cursorClass}`}
      />

      {/* Bottom-left coordinate & cell inspector HUD */}
      <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-md bg-[#0D1117]/90 border border-white/[0.08] text-xs text-[#C9D1D9]">
        <span className="font-mono tabular-nums">
          {hoverCell ? `X: ${hoverCell.x}, Y: ${hoverCell.y}` : 'X: —, Y: —'}
        </span>
        <span className="text-white/20" aria-hidden="true">
          ·
        </span>
        <span>
          {inspectedSingleCell
            ? `Seleccionat (${inspectedSingleCell.x}, ${inspectedSingleCell.y}): ${
                inspectedSingleCell.type
                  ? CUBE_DEFINITIONS[inspectedSingleCell.type].label
                  : 'Buit'
              }`
            : selectionNorm
              ? `Àrea: ${selectionNorm.width} × ${selectionNorm.height}`
              : hoveredType
                ? CUBE_DEFINITIONS[hoveredType].label
                : 'Cel·la buida'}
        </span>
      </div>

      {/* Bottom-right pan controls for easy horizontal/vertical movement */}
      <div
        className="absolute bottom-3 right-3 flex items-center gap-1 p-1 rounded-md bg-[#0D1117]/90 border border-white/[0.08]"
        aria-label="Desplaçament ràpid pel mapa"
      >
        <button
          type="button"
          onClick={() => onChangeCamera(camX - 5, camY)}
          title="Moure a l'esquerra (Fletxa esquerra)"
          aria-label="Moure a l'esquerra"
          className="p-1.5 rounded text-[#C9D1D9] hover:bg-[#1F293B] hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onChangeCamera(camX, camY - 5)}
          title="Moure amunt (Fletxa amunt)"
          aria-label="Moure amunt"
          className="p-1.5 rounded text-[#C9D1D9] hover:bg-[#1F293B] hover:text-white transition-colors cursor-pointer"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onChangeCamera(camX, camY + 5)}
          title="Moure avall (Fletxa avall)"
          aria-label="Moure avall"
          className="p-1.5 rounded text-[#C9D1D9] hover:bg-[#1F293B] hover:text-white transition-colors cursor-pointer"
        >
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onChangeCamera(camX + 5, camY)}
          title="Moure a la dreta (Fletxa dreta)"
          aria-label="Moure a la dreta"
          className="p-1.5 rounded text-[#C9D1D9] hover:bg-[#1F293B] hover:text-white transition-colors cursor-pointer"
        >
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

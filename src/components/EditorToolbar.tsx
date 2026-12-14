import React from 'react';
import {
  ClipboardCopy,
  ClipboardPaste,
  Crosshair,
  Frame,
  Hand,
  PaintBucket,
  Pencil,
  Redo2,
  Trash2,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MAX_BOXES, MAX_GEMS, type PaintMode } from '../types/map.ts';

interface EditorToolbarProps {
  paintMode: PaintMode;
  onChangePaintMode: (mode: PaintMode) => void;
  isPanningMode: boolean;
  onTogglePanMode: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  zoomCellSize: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onWrapBorder: () => void;
  onRequestClearAll: () => void;
  hasTiles: boolean;
  gemCount: number;
  boxCount: number;
  hasSelection: boolean;
  hasClipboard: boolean;
  isPasteMode: boolean;
  onCopySelection: () => void;
  onStartPaste: () => void;
  onDeleteSelection: () => void;
  onClearSelection: () => void;
}

export const EditorToolbar: React.FC<EditorToolbarProps> = ({
  paintMode,
  onChangePaintMode,
  isPanningMode,
  onTogglePanMode,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  zoomCellSize,
  onZoomIn,
  onZoomOut,
  onResetView,
  onWrapBorder,
  onRequestClearAll,
  hasTiles,
  gemCount,
  boxCount,
  hasSelection,
  hasClipboard,
  isPasteMode,
  onCopySelection,
  onStartPaste,
  onDeleteSelection,
  onClearSelection,
}) => {
  const zoomPercent = Math.round((zoomCellSize / 28) * 100);

  return (
    <div className="shrink-0 bg-[#131924] border-b border-white/[0.08] px-4 py-2 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {/* Paint vs Flood Fill vs Pan */}
        <div
          className="inline-flex items-center p-0.5 bg-[#0D1117] border border-white/[0.08] rounded-md"
          role="group"
          aria-label="Mode de dibuix"
        >
          <button
            type="button"
            onClick={() => {
              if (isPanningMode) onTogglePanMode();
              onChangePaintMode('brush');
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !isPanningMode && paintMode === 'brush'
                ? 'bg-[#1F293B] text-amber-400'
                : 'text-[#8B949E] hover:text-[#E6EDF3]'
            }`}
            title="Pinzell normal (B)"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Pinzell</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (isPanningMode) onTogglePanMode();
              onChangePaintMode('fill');
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !isPanningMode && paintMode === 'fill'
                ? 'bg-[#1F293B] text-amber-400'
                : 'text-[#8B949E] hover:text-[#E6EDF3]'
            }`}
            title="Omplir zona connectada (G)"
          >
            <PaintBucket className="w-3.5 h-3.5" />
            <span>Omplir zona</span>
          </button>
          <button
            type="button"
            onClick={onTogglePanMode}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isPanningMode
                ? 'bg-[#1F293B] text-amber-400'
                : 'text-[#8B949E] hover:text-[#E6EDF3]'
            }`}
            title="Moure el mapa (també pots mantenir Espai o arrossegar amb el botó dret)"
          >
            <Hand className="w-3.5 h-3.5" />
            <span>Moure</span>
          </button>
        </div>

        <div className="h-5 w-px bg-white/[0.08]" aria-hidden="true" />

        {/* Undo / Redo */}
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Desfer (Ctrl+Z)"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-white/[0.08] bg-[#171F2E] text-[#E6EDF3] hover:bg-[#202B3F] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Desfer</span>
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Refer (Ctrl+Y)"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-white/[0.08] bg-[#171F2E] text-[#E6EDF3] hover:bg-[#202B3F] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
            <span>Refer</span>
          </button>
        </div>

        <div className="h-5 w-px bg-white/[0.08]" aria-hidden="true" />

        {/* Zoom Controls */}
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={onZoomOut}
            title="Reduir zoom"
            aria-label="Reduir zoom"
            className="p-1.5 rounded-md border border-white/[0.08] bg-[#171F2E] text-[#E6EDF3] hover:bg-[#202B3F] transition-colors cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-xs tabular-nums text-[#C9D1D9] min-w-[46px] text-center">
            {zoomPercent}%
          </span>
          <button
            type="button"
            onClick={onZoomIn}
            title="Ampliar zoom"
            aria-label="Ampliar zoom"
            className="p-1.5 rounded-md border border-white/[0.08] bg-[#171F2E] text-[#E6EDF3] hover:bg-[#202B3F] transition-colors cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onResetView}
            title="Centrar vista a l'origen o contingut del mapa"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-white/[0.08] bg-[#171F2E] text-[#E6EDF3] hover:bg-[#202B3F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Centrar</span>
          </button>
        </div>

        <div className="h-5 w-px bg-white/[0.08]" aria-hidden="true" />

        {/* Automatic flesh border wrapper */}
        <button
          type="button"
          onClick={onWrapBorder}
          disabled={!hasTiles}
          title="Rodejar tot el mapa automàticament amb el bloc de frontera color carn"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-white/[0.08] bg-[#171F2E] text-[#E6EDF3] hover:bg-[#202B3F] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Frame className="w-3.5 h-3.5 text-[#F5C6A5]" />
          <span>Rodejar mapa</span>
        </button>

        {/* Selection Clipboard Actions */}
        {(hasSelection || hasClipboard) && (
          <>
            <div className="h-5 w-px bg-white/[0.08]" aria-hidden="true" />
            <div className="inline-flex items-center gap-1">
              {hasSelection && (
                <button
                  type="button"
                  onClick={onCopySelection}
                  title="Copiar àrea seleccionada (Ctrl+C)"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-white/[0.08] bg-[#171F2E] text-[#E6EDF3] hover:bg-[#202B3F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ClipboardCopy className="w-3.5 h-3.5" />
                  <span>Copiar</span>
                </button>
              )}
              {hasClipboard && (
                <button
                  type="button"
                  onClick={onStartPaste}
                  title="Enganxar còpia al mapa (Ctrl+V)"
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isPasteMode
                      ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                      : 'border-white/[0.08] bg-[#171F2E] text-[#E6EDF3] hover:bg-[#202B3F]'
                  }`}
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>{isPasteMode ? 'Clica per enganxar' : 'Enganxar'}</span>
                </button>
              )}
              {hasSelection && (
                <>
                  <button
                    type="button"
                    onClick={onDeleteSelection}
                    title="Esborrar blocs de la selecció (Supr)"
                    className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-md border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Buidar àrea</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClearSelection}
                    title="Desseleccionar (Esc)"
                    aria-label="Desseleccionar"
                    className="p-1.5 rounded-md border border-white/[0.08] bg-[#171F2E] text-[#8B949E] hover:text-[#E6EDF3] transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>

      {/* Right side: Jump note (left of gems) + visible GEMMES/CAIXES counters + Clear All */}
      <div className="flex flex-wrap items-center gap-4 shrink-0">
        <span className="text-xs font-medium text-[#C9D1D9] whitespace-nowrap">
          El personatge fa un salt de 5 quadrats
        </span>

        <span className="text-white/20" aria-hidden="true">
          ·
        </span>

        <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
          <span
            className={
              gemCount >= MAX_GEMS ? 'text-red-400 font-semibold' : 'text-emerald-400 font-medium'
            }
          >
            GEMMES: {gemCount}/{MAX_GEMS}
          </span>
          <span className="text-white/20" aria-hidden="true">
            ·
          </span>
          <span
            className={
              boxCount >= MAX_BOXES ? 'text-red-400 font-semibold' : 'text-orange-400 font-medium'
            }
          >
            CAIXES: {boxCount}/{MAX_BOXES}
          </span>
        </div>

        <button
          type="button"
          onClick={onRequestClearAll}
          disabled={!hasTiles}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Esborrar tot</span>
        </button>
      </div>
    </div>
  );
};

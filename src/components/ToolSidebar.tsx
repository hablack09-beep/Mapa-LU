import React from 'react';
import { Eraser, MousePointer2 } from 'lucide-react';
import {
  MAX_BOXES,
  MAX_GEMS,
  SIDEBAR_TOOLS,
  type EditorToolId,
} from '../types/map.ts';
import { CubeSwatch } from './CubeSwatch.tsx';

interface ToolSidebarProps {
  activeTool: EditorToolId;
  onSelectTool: (tool: EditorToolId) => void;
  gemCount: number;
  boxCount: number;
}

export const ToolSidebar: React.FC<ToolSidebarProps> = ({
  activeTool,
  onSelectTool,
  gemCount,
  boxCount,
}) => {
  return (
    <aside
      className="w-[264px] shrink-0 bg-[#131924] border-r border-white/[0.08] flex flex-col overflow-hidden"
      aria-label="Barra d'eines de l'editor"
    >
      <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold text-[#E6EDF3]">
          Eines de construcció
        </h2>
        <span className="font-mono text-[11px] text-[#8B949E] tabular-nums">
          12 eines
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {SIDEBAR_TOOLS.map((tool) => {
          const isActive = activeTool === tool.id;
          const isGem = tool.id === 'gem';
          const isBox = tool.id === 'box';
          const isGemFull = isGem && gemCount >= MAX_GEMS;
          const isBoxFull = isBox && boxCount >= MAX_BOXES;
          const gemsRemaining = MAX_GEMS - gemCount;
          const boxesRemaining = MAX_BOXES - boxCount;

          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectTool(tool.id)}
              title={`${tool.label} (${tool.shortcut})`}
              className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md text-left transition-colors cursor-pointer border ${
                isActive
                  ? 'bg-[#1F293B] border-amber-400/90 text-[#E6EDF3]'
                  : 'bg-transparent border-transparent text-[#C9D1D9] hover:bg-[#1A2231] hover:border-white/[0.06]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {tool.id === 'select' ? (
                  <span className="w-5 h-5 shrink-0 inline-flex items-center justify-center rounded bg-[#1C2433] border border-white/15 text-[#E6EDF3]">
                    <MousePointer2 className="w-3.5 h-3.5" />
                  </span>
                ) : tool.id === 'eraser' ? (
                  <span className="w-5 h-5 shrink-0 inline-flex items-center justify-center rounded bg-[#1C2433] border border-white/15 text-[#E6EDF3]">
                    <Eraser className="w-3.5 h-3.5" />
                  </span>
                ) : (
                  <CubeSwatch type={tool.id} size={20} />
                )}

                <span className="text-[13px] font-medium truncate">
                  {tool.label}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {isGem && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isGemFull ? 'text-red-400 font-semibold' : 'text-emerald-400'
                    }`}
                    title={`Disponibles: ${gemsRemaining} de ${MAX_GEMS}`}
                  >
                    {gemsRemaining} disp. ({gemCount}/{MAX_GEMS})
                  </span>
                )}
                {isBox && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isBoxFull ? 'text-red-400 font-semibold' : 'text-orange-400'
                    }`}
                    title={`Disponibles: ${boxesRemaining} de ${MAX_BOXES}`}
                  >
                    {boxesRemaining} disp. ({boxCount}/{MAX_BOXES})
                  </span>
                )}
                {!isGem && !isBox && (
                  <span className="font-mono text-[10px] text-[#6E7681]">
                    {tool.shortcut}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="p-3 border-t border-white/[0.08] bg-[#0F151F] text-xs text-[#8B949E] space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-medium text-[#C9D1D9]">Límits obligatoris</span>
        </div>
        <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
          <span>GEMMES: {gemCount}/{MAX_GEMS}</span>
          <span className={gemCount >= MAX_GEMS ? 'text-red-400' : 'text-[#8B949E]'}>
            {MAX_GEMS - gemCount} lliures
          </span>
        </div>
        <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
          <span>CAIXES: {boxCount}/{MAX_BOXES}</span>
          <span className={boxCount >= MAX_BOXES ? 'text-red-400' : 'text-[#8B949E]'}>
            {MAX_BOXES - boxCount} lliures
          </span>
        </div>
      </div>
    </aside>
  );
};

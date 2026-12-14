import React from 'react';
import { Download } from 'lucide-react';

export type AppView = 'editor' | 'gallery';

interface TopBarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  hasTiles: boolean;
  onExportLocalJson: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onChangeView,
  hasTiles,
  onExportLocalJson,
}) => {
  return (
    <header className="h-14 shrink-0 border-b border-white/[0.08] bg-[#131924] px-6 flex items-center justify-between gap-8">
      <button
        type="button"
        onClick={() => onChangeView('editor')}
        className="font-display text-lg font-bold tracking-tight text-[#E6EDF3] whitespace-nowrap shrink-0 hover:text-amber-400 transition-colors cursor-pointer"
      >
        PixelForge 2D
      </button>

      <nav className="flex items-center gap-6" aria-label="Navegació principal">
        <button
          type="button"
          onClick={() => onChangeView('editor')}
          className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
            activeView === 'editor'
              ? 'text-[#E6EDF3] border-amber-400'
              : 'text-[#8B949E] border-transparent hover:text-[#E6EDF3]'
          }`}
        >
          Editor de mapes
        </button>
        <button
          type="button"
          onClick={() => onChangeView('gallery')}
          className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
            activeView === 'gallery'
              ? 'text-[#E6EDF3] border-amber-400'
              : 'text-[#8B949E] border-transparent hover:text-[#E6EDF3]'
          }`}
        >
          Galeria de mapes
        </button>
      </nav>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onExportLocalJson}
          disabled={!hasTiles}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#E6EDF3] bg-[#1C2433] border border-white/[0.08] rounded-md hover:bg-[#232D3F] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Exportar JSON</span>
        </button>
      </div>
    </header>
  );
};

import React from 'react';
import { LogIn, LogOut } from 'lucide-react';
import type { SupabaseUser } from '../lib/supabase.ts';

export type AppView = 'editor' | 'gallery';

interface TopBarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  user: SupabaseUser | null;
  authLoading: boolean;
  onOpenAuthModal: () => void;
  onSignOut: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onChangeView,
  user,
  authLoading,
  onOpenAuthModal,
  onSignOut,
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

      <div className="flex items-center gap-3 shrink-0">
        {authLoading ? (
          <span className="text-xs text-[#8B949E] whitespace-nowrap shrink-0">
            Comprovant sessió...
          </span>
        ) : user ? (
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline-block text-xs text-[#C9D1D9] truncate max-w-[210px]">
              {user.email}
            </span>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E6EDF3] bg-[#1C2433] border border-white/[0.08] rounded-md hover:bg-[#232D3F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sortir</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenAuthModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0D1117] bg-amber-400 rounded-md hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Iniciar sessió</span>
          </button>
        )}
      </div>
    </header>
  );
};

import React, { useMemo, useState } from 'react';
import {
  Download,
  FileText,
  FolderOpen,
  LogIn,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  computeBounds,
  MAX_BOXES,
  MAX_GEMS,
  type SubmittedMapRecord,
} from '../types/map.ts';
import {
  buildExportJson,
  triggerJsonDownload,
  triggerTxtDownload,
} from '../lib/mapEngine.ts';
import type { SupabaseUser } from '../lib/supabase.ts';
import { MapPreviewCanvas } from './MapPreviewCanvas.tsx';

interface MapGalleryProps {
  user: SupabaseUser | null;
  maps: SubmittedMapRecord[];
  loading: boolean;
  error: string | null;
  onOpenAuthModal: () => void;
  onRefresh: () => void;
  onOpenInEditor: (map: SubmittedMapRecord) => void;
  onDeleteMap: (id: number) => Promise<void>;
  onGoToEditor: () => void;
}

export const MapGallery: React.FC<MapGalleryProps> = ({
  user,
  maps,
  loading,
  error,
  onOpenAuthModal,
  onRefresh,
  onOpenInEditor,
  onDeleteMap,
  onGoToEditor,
}) => {
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const filteredMaps = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return maps;
    return maps.filter(
      (m) =>
        m.nom_mapa.toLowerCase().includes(q) ||
        m.creador.toLowerCase().includes(q) ||
        String(m.numero_mapa).includes(q),
    );
  }, [maps, search]);

  const handleDownloadJson = (map: SubmittedMapRecord) => {
    const tiles = map.dades_mapa?.tiles ?? [];
    const json = buildExportJson({
      creatorName: map.creador,
      mapName: map.nom_mapa,
      mapNumber: map.numero_mapa,
      tiles,
      createdAt: map.created_at,
    });
    triggerJsonDownload(json);
  };

  const handleDownloadTxt = (map: SubmittedMapRecord) => {
    const tiles = map.dades_mapa?.tiles ?? [];
    triggerTxtDownload({
      creatorName: map.creador,
      mapName: map.nom_mapa,
      mapNumber: map.numero_mapa,
      tiles,
      createdAt: map.created_at,
    });
  };

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      await onDeleteMap(id);
    } finally {
      setDeletingId(null);
    }
  };

  if (!user) {
    return (
      <main className="flex-1 flex items-center justify-center p-8 bg-[#0D1117]">
        <div className="max-w-md w-full rounded-lg bg-[#131924] border border-white/[0.08] p-8 text-center space-y-4">
          <h1 className="font-display text-xl font-semibold text-[#E6EDF3]">
            Galeria de mapes enviats
          </h1>
          <p className="text-sm text-[#8B949E] leading-relaxed">
            Cal tenir la sessió iniciada a Supabase per veure els mapes enviats, previsualitzar-los i descarregar-los en JSON o TXT.
          </p>
          <button
            type="button"
            onClick={onOpenAuthModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-md bg-amber-400 text-[#0D1117] hover:bg-amber-300 transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Iniciar sessió</span>
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 overflow-y-auto bg-[#0D1117] px-6 py-8">
      <div className="max-w-[1200px] mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#E6EDF3] text-balance">
              Galeria de mapes enviats
            </h1>
            <p className="text-sm text-[#8B949E] mt-1">
              Revisa els nivells de la taula <code className="font-mono text-xs text-[#C9D1D9]">mapes</code>, obre&apos;ls a l&apos;editor o descarrega&apos;ls en JSON i TXT.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-[#6E7681] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cercar per nom, creador o número..."
                className="pl-9 pr-3 py-2 text-sm rounded-md bg-[#131924] border border-white/[0.1] text-[#E6EDF3] placeholder:text-[#6E7681] focus:outline-none focus:border-amber-400 w-64"
              />
            </div>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-white/[0.08] bg-[#131924] text-[#E6EDF3] hover:bg-[#1C2433] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Actualitzar</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-md bg-red-500/10 border border-red-500/30 flex items-center justify-between gap-4 text-sm text-red-300">
            <span>{error}</span>
            <button
              type="button"
              onClick={onRefresh}
              className="px-3 py-1.5 text-xs font-medium rounded bg-red-500/20 hover:bg-red-500/30 text-red-200 cursor-pointer shrink-0"
            >
              Reintentar
            </button>
          </div>
        )}

        {loading && maps.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-lg bg-[#131924] border border-white/[0.08] overflow-hidden animate-pulse"
              >
                <div className="h-[180px] bg-[#1B2332]" />
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-[#1F293B] rounded w-2/3" />
                  <div className="h-3 bg-[#1F293B] rounded w-1/2" />
                  <div className="h-8 bg-[#1F293B] rounded w-full mt-2" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredMaps.length === 0 ? (
          <div className="rounded-lg bg-[#131924] border border-white/[0.08] p-12 text-center space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#E6EDF3]">
              {search.trim()
                ? 'Cap mapa coincideix amb la cerca'
                : 'Encara no hi ha mapes enviats'}
            </h2>
            <p className="text-sm text-[#8B949E] max-w-md mx-auto">
              {search.trim()
                ? 'Prova amb un altre nom de mapa, creador o número de nivell.'
                : 'Dissenya el primer nivell a l’editor i envia’l perquè aparegui aquí llest per descarregar en JSON o TXT.'}
            </p>
            {!search.trim() && (
              <button
                type="button"
                onClick={onGoToEditor}
                className="inline-flex items-center justify-center px-4 py-2 text-sm font-semibold rounded-md bg-amber-400 text-[#0D1117] hover:bg-amber-300 transition-colors cursor-pointer"
              >
                Crear primer mapa
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredMaps.map((map) => {
              const tiles = map.dades_mapa?.tiles ?? [];
              const bounds =
                map.dades_mapa?.bounds ?? computeBounds(tiles);
              const isOwner = user.id === map.user_id;
              const formattedDate = new Date(map.created_at).toLocaleDateString('ca-ES', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              });

              return (
                <article
                  key={map.id}
                  className="rounded-lg bg-[#131924] border border-white/[0.08] overflow-hidden flex flex-col"
                >
                  <MapPreviewCanvas tiles={tiles} bounds={bounds} />

                  <div className="p-4 flex-1 flex flex-col gap-3">
                    <div>
                      <h3 className="font-display text-base font-semibold text-[#E6EDF3] truncate">
                        <span className="font-mono text-amber-400 mr-1.5 tabular-nums">
                          #{map.numero_mapa}
                        </span>
                        {map.nom_mapa}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-[#8B949E] mt-1">
                        <span>Per {map.creador}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formattedDate}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[#C9D1D9] border-t border-white/[0.06] pt-3">
                      <span>
                        {map.amplada}×{map.alcada}
                      </span>
                      <span className="text-white/20" aria-hidden="true">
                        ·
                      </span>
                      <span>{tiles.length} cubs</span>
                      <span className="text-white/20" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-emerald-400">
                        GEMMES: {map.gemmes_count}/{MAX_GEMS}
                      </span>
                      <span className="text-white/20" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-orange-400">
                        CAIXES: {map.caixes_count}/{MAX_BOXES}
                      </span>
                    </div>

                    <div className="mt-auto pt-2 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleDownloadJson(map)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-amber-400 text-[#0D1117] hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Descarregar JSON</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDownloadTxt(map)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border border-white/[0.12] bg-[#1C2433] text-[#E6EDF3] hover:bg-[#253044] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Descarregar TXT</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenInEditor(map)}
                          title="Carregar aquest mapa a l'editor"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-white/[0.08] bg-[#171F2E] text-[#E6EDF3] hover:bg-[#232D3F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          <span>Obrir</span>
                        </button>

                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => handleDelete(map.id)}
                            disabled={deletingId === map.id}
                            title="Esborrar mapa"
                            aria-label="Esborrar mapa"
                            className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium rounded-md border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20 disabled:opacity-40 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Esborrar</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};

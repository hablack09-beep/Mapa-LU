import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileText,
  FolderOpen,
  Lock,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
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
import { MapPreviewCanvas } from './MapPreviewCanvas.tsx';

interface MapGalleryProps {
  maps: SubmittedMapRecord[];
  loading: boolean;
  error: string | null;
  isAdmin: boolean;
  onAdminLogin: (password: string) => Promise<void>;
  onAdminLogout: () => void;
  onRefresh: () => void;
  onOpenInEditor: (map: SubmittedMapRecord) => void;
  onDeleteMap: (id: number) => Promise<void>;
  onGoToEditor: () => void;
}

export const MapGallery: React.FC<MapGalleryProps> = ({
  maps,
  loading,
  error,
  isAdmin,
  onAdminLogin,
  onAdminLogout,
  onRefresh,
  onOpenInEditor,
  onDeleteMap,
  onGoToEditor,
}) => {
  const [search, setSearch] = useState('');

  // Admin password modal state
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminChecking, setAdminChecking] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);

  // Confirm delete modal state
  const [mapToDelete, setMapToDelete] = useState<SubmittedMapRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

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

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    if (!adminPassword) {
      setAdminError('Introdueix la contrasenya.');
      return;
    }

    setAdminChecking(true);
    try {
      await onAdminLogin(adminPassword);
      setAdminPassword('');
      setAdminModalOpen(false);
    } catch (err: unknown) {
      setAdminError(
        err instanceof Error ? err.message : 'Contrasenya incorrecta.',
      );
    } finally {
      setAdminChecking(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!mapToDelete) return;
    setDeleting(true);
    try {
      await onDeleteMap(mapToDelete.id);
      setMapToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="flex-1 overflow-y-auto bg-[#0D1117] px-6 py-8 flex flex-col">
      <div className="max-w-[1200px] w-full mx-auto flex-1 flex flex-col justify-between gap-12">
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#E6EDF3] text-balance">
                Galeria de mapes enviats
              </h1>
              <p className="text-sm text-[#8B949E] mt-1">
                Revisa els nivells publicats, obre&apos;ls a l&apos;editor o descarrega&apos;ls en JSON i TXT.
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

                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => setMapToDelete(map)}
                              title="Esborrar mapa publicat"
                              aria-label={`Esborrar ${map.nom_mapa}`}
                              className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium rounded-md border border-red-500/35 bg-red-500/15 text-red-300 hover:bg-red-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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

        {/* Discreet Admin section at the bottom of the Gallery page */}
        <footer className="pt-6 border-t border-white/[0.06] flex items-center justify-between text-xs text-[#6E7681]">
          <span>
            {filteredMaps.length} {filteredMaps.length === 1 ? 'mapa' : 'mapes'} mostrats
          </span>

          {isAdmin ? (
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-amber-400 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Mode Admin actiu</span>
              </span>
              <button
                type="button"
                onClick={onAdminLogout}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-white/[0.08] bg-[#131924] text-[#C9D1D9] hover:text-white hover:bg-[#1C2433] transition-colors cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
                <span>Sortir d&apos;Admin</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAdminError(null);
                setAdminPassword('');
                setAdminModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 text-[#6E7681] hover:text-[#C9D1D9] transition-colors cursor-pointer"
            >
              <Lock className="w-3 h-3" />
              <span>Admin</span>
            </button>
          )}
        </footer>
      </div>

      {/* Admin Password Modal */}
      {adminModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-modal-title"
        >
          <div className="w-full max-w-sm rounded-lg bg-[#131924] border border-white/[0.1] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
              <h2
                id="admin-modal-title"
                className="font-display text-sm font-semibold text-[#E6EDF3]"
              >
                Accés Admin
              </h2>
              <button
                type="button"
                onClick={() => setAdminModalOpen(false)}
                aria-label="Tancar modal"
                className="p-1 rounded-md text-[#8B949E] hover:text-[#E6EDF3] hover:bg-[#1C2433] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAdminSubmit} className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password-input"
                  className="block text-xs font-medium text-[#C9D1D9]"
                >
                  Contrasenya d&apos;administrador
                </label>
                <input
                  id="admin-password-input"
                  type="password"
                  autoFocus
                  required
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Introdueix la contrasenya"
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#0D1117] border border-white/[0.1] text-[#E6EDF3] placeholder:text-[#6E7681] focus:outline-none focus:border-amber-400 transition-colors"
                />
              </div>

              {adminError && (
                <div
                  role="alert"
                  className="p-2.5 rounded-md bg-red-500/10 border border-red-500/30 text-xs text-red-300"
                >
                  {adminError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAdminModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium rounded-md border border-white/[0.08] bg-[#1C2433] text-[#E6EDF3] hover:bg-[#232D3F] transition-colors cursor-pointer"
                >
                  Cancel·lar
                </button>
                <button
                  type="submit"
                  disabled={adminChecking}
                  className="px-4 py-2 text-xs font-semibold rounded-md bg-amber-400 text-[#0D1117] hover:bg-amber-300 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {adminChecking ? 'Comprovant...' : 'Entrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {mapToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-map-modal-title"
        >
          <div className="w-full max-w-md rounded-lg bg-[#131924] border border-white/[0.1] p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-md bg-red-500/15 text-red-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3
                  id="delete-map-modal-title"
                  className="font-display text-base font-semibold text-[#E6EDF3]"
                >
                  Esborrar mapa publicat?
                </h3>
                <p className="text-sm text-[#8B949E] leading-relaxed">
                  Aquesta acció eliminarà permanentment el mapa{' '}
                  <span className="font-semibold text-[#E6EDF3]">
                    #{mapToDelete.numero_mapa} · {mapToDelete.nom_mapa}
                  </span>{' '}
                  (de {mapToDelete.creador}) de la galeria i de la base de dades.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setMapToDelete(null)}
                className="px-4 py-2 text-xs font-medium rounded-md border border-white/[0.08] bg-[#1C2433] text-[#E6EDF3] hover:bg-[#232D3F] transition-colors cursor-pointer"
              >
                Cancel·lar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-xs font-semibold rounded-md bg-red-600 text-white hover:bg-red-500 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {deleting ? 'Esborrant...' : 'Sí, esborrar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

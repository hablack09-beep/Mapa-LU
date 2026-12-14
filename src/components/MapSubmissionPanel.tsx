import React from 'react';
import { CheckCircle2, Download, Send } from 'lucide-react';
import {
  MAX_BOXES,
  MAX_GEMS,
  MAX_GOALS,
  MAX_STARTS,
  type MapBounds,
} from '../types/map.ts';

interface MapSubmissionPanelProps {
  creatorName: string;
  mapName: string;
  mapNumber: string;
  onChangeCreatorName: (val: string) => void;
  onChangeMapName: (val: string) => void;
  onChangeMapNumber: (val: string) => void;
  tileCount: number;
  gemCount: number;
  boxCount: number;
  startCount: number;
  goalCount: number;
  bounds: MapBounds;
  isSubmitting: boolean;
  submitError: string | null;
  submitSuccessMessage: string | null;
  onSubmit: (e: React.FormEvent) => void;
  onExportLocalJson: () => void;
  onGoToGallery: () => void;
}

export const MapSubmissionPanel: React.FC<MapSubmissionPanelProps> = ({
  creatorName,
  mapName,
  mapNumber,
  onChangeCreatorName,
  onChangeMapName,
  onChangeMapNumber,
  tileCount,
  gemCount,
  boxCount,
  startCount,
  goalCount,
  bounds,
  isSubmitting,
  submitError,
  submitSuccessMessage,
  onSubmit,
  onExportLocalJson,
  onGoToGallery,
}) => {
  const parsedNumber = Number(mapNumber);
  const hasRequiredFields =
    creatorName.trim().length > 0 &&
    mapName.trim().length > 0 &&
    mapNumber.trim().length > 0 &&
    Number.isInteger(parsedNumber) &&
    parsedNumber >= 1;

  const hasExactStartAndGoal =
    startCount === MAX_STARTS && goalCount === MAX_GOALS;
  const isWithinLimits =
    gemCount <= MAX_GEMS &&
    boxCount <= MAX_BOXES &&
    hasExactStartAndGoal;

  return (
    <aside
      className="w-[304px] shrink-0 bg-[#131924] border-l border-white/[0.08] flex flex-col overflow-y-auto"
      aria-label="Informació i enviament del mapa"
    >
      <div className="px-5 py-3.5 border-b border-white/[0.08]">
        <h2 className="font-display text-sm font-semibold text-[#E6EDF3]">
          Informació del mapa
        </h2>
        <p className="text-xs text-[#8B949E] mt-0.5">
          Omple totes les dades abans d&apos;enviar-lo.
        </p>
      </div>

      <form onSubmit={onSubmit} className="p-5 space-y-4 flex-1 flex flex-col">
        <div className="space-y-1.5">
          <label
            htmlFor="creator-name"
            className="block text-xs font-medium text-[#C9D1D9]"
          >
            Nom del creador <span className="text-amber-400">*</span>
          </label>
          <input
            id="creator-name"
            type="text"
            maxLength={80}
            required
            value={creatorName}
            onChange={(e) => onChangeCreatorName(e.target.value)}
            placeholder="Ex. Marc Vila"
            className="w-full px-3 py-2 text-sm rounded-md bg-[#0D1117] border border-white/[0.1] text-[#E6EDF3] placeholder:text-[#6E7681] focus:outline-none focus:border-amber-400 transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="map-name"
            className="block text-xs font-medium text-[#C9D1D9]"
          >
            Nom del mapa <span className="text-amber-400">*</span>
          </label>
          <input
            id="map-name"
            type="text"
            maxLength={80}
            required
            value={mapName}
            onChange={(e) => onChangeMapName(e.target.value)}
            placeholder="Ex. Salt de la Cova"
            className="w-full px-3 py-2 text-sm rounded-md bg-[#0D1117] border border-white/[0.1] text-[#E6EDF3] placeholder:text-[#6E7681] focus:outline-none focus:border-amber-400 transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="map-number"
            className="block text-xs font-medium text-[#C9D1D9]"
          >
            Número del mapa <span className="text-amber-400">*</span>
          </label>
          <input
            id="map-number"
            type="number"
            min={1}
            max={99999}
            step={1}
            required
            value={mapNumber}
            onChange={(e) => onChangeMapNumber(e.target.value)}
            placeholder="Ex. 1"
            className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-md bg-[#0D1117] border border-white/[0.1] text-[#E6EDF3] placeholder:text-[#6E7681] focus:outline-none focus:border-amber-400 transition-colors"
          />
        </div>

        <div className="border-t border-white/[0.08] pt-4 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#8B949E]">Blocs pintats</span>
            <span className="font-mono tabular-nums text-[#E6EDF3]">
              {tileCount}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#8B949E]">Dimensions</span>
            <span className="font-mono tabular-nums text-[#E6EDF3]">
              {tileCount > 0 ? `${bounds.width} × ${bounds.height}` : '0 × 0'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#8B949E]">PUNT D&apos;INICI</span>
            <span
              className={`font-mono tabular-nums ${
                startCount === MAX_STARTS ? 'text-teal-400' : 'text-amber-400'
              }`}
            >
              {startCount}/{MAX_STARTS}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#8B949E]">PORTA FINAL</span>
            <span
              className={`font-mono tabular-nums ${
                goalCount === MAX_GOALS ? 'text-yellow-300' : 'text-amber-400'
              }`}
            >
              {goalCount}/{MAX_GOALS}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#8B949E]">GEMMES</span>
            <span
              className={`font-mono tabular-nums ${
                gemCount > MAX_GEMS ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {gemCount}/{MAX_GEMS}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#8B949E]">CAIXES</span>
            <span
              className={`font-mono tabular-nums ${
                boxCount > MAX_BOXES ? 'text-red-400' : 'text-orange-400'
              }`}
            >
              {boxCount}/{MAX_BOXES}
            </span>
          </div>
        </div>

        {tileCount > 0 && !hasExactStartAndGoal && (
          <div className="p-2.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 leading-relaxed">
            Cal col·locar exactament 1 Punt d&apos;inici turquesa i 1 Porta final groga abans d&apos;enviar.
          </div>
        )}

        {submitError && (
          <div
            role="alert"
            className="p-3 rounded-md bg-red-500/10 border border-red-500/30 text-xs text-red-300 leading-relaxed"
          >
            {submitError}
          </div>
        )}

        {submitSuccessMessage && (
          <div className="p-3 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 space-y-2">
            <div className="flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{submitSuccessMessage}</span>
            </div>
            <button
              type="button"
              onClick={onGoToGallery}
              className="text-emerald-200 underline hover:text-white cursor-pointer"
            >
              Obrir a la galeria de mapes
            </button>
          </div>
        )}

        <div className="mt-auto pt-4 space-y-2.5">
          <button
            type="submit"
            disabled={
              isSubmitting || !hasRequiredFields || tileCount === 0 || !isWithinLimits
            }
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md bg-amber-400 text-[#0D1117] hover:bg-amber-300 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{isSubmitting ? 'Enviant mapa...' : 'ENVIAR MAPA'}</span>
          </button>

          <button
            type="button"
            onClick={onExportLocalJson}
            disabled={tileCount === 0}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-md border border-white/[0.1] bg-[#1C2433] text-[#E6EDF3] hover:bg-[#232D3F] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar JSON local</span>
          </button>
        </div>
      </form>
    </aside>
  );
};

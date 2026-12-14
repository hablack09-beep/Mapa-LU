import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmClearModalProps {
  open: boolean;
  tileCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmClearModal: React.FC<ConfirmClearModalProps> = ({
  open,
  tileCount,
  onCancel,
  onConfirm,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="clear-modal-title"
    >
      <div className="w-full max-w-md rounded-lg bg-[#131924] border border-white/[0.1] p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-md bg-red-500/15 text-red-400 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3
              id="clear-modal-title"
              className="font-display text-base font-semibold text-[#E6EDF3]"
            >
              Esborrar tot el mapa?
            </h3>
            <p className="text-sm text-[#8B949E] leading-relaxed">
              Aquesta acció eliminarà tots els{' '}
              <span className="font-mono text-[#E6EDF3] tabular-nums">
                {tileCount}
              </span>{' '}
              cubs del llenç actual. Podràs recuperar-ho amb «Desfer» si ho necessites.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-medium rounded-md border border-white/[0.08] bg-[#1C2433] text-[#E6EDF3] hover:bg-[#232D3F] transition-colors cursor-pointer"
          >
            Cancel·lar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 text-xs font-semibold rounded-md bg-red-600 text-white hover:bg-red-500 transition-colors cursor-pointer"
          >
            Sí, esborrar tot
          </button>
        </div>
      </div>
    </div>
  );
};

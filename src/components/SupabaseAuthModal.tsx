import React, { useState } from 'react';
import { LogIn, UserPlus, X } from 'lucide-react';
import {
  isSupabaseConfigured,
  mapSupabaseError,
  supabase,
} from '../lib/supabase.ts';

interface SupabaseAuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export const SupabaseAuthModal: React.FC<SupabaseAuthModalProps> = ({
  open,
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!isSupabaseConfigured || !supabase) {
      setError(
        'Falta configurar VITE_SUPABASE_URL i VITE_SUPABASE_ANON_KEY a les variables d’entorn del projecte.',
      );
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Introdueix un correu electrònic vàlid.');
      return;
    }
    if (password.length < 6) {
      setError('La contrasenya ha de tenir com a mínim 6 caràcters.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInError) {
          throw new Error(mapSupabaseError(signInError.message));
        }
        onSuccess('Sessió iniciada correctament.');
        onClose();
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });
        if (signUpError) {
          throw new Error(mapSupabaseError(signUpError.message));
        }
        if (data.session) {
          onSuccess('Compte creat i sessió iniciada correctament.');
          onClose();
        } else {
          setInfoMessage(
            'Compte creat! Revisa el teu correu electrònic per confirmar l’adreça abans d’iniciar sessió.',
          );
        }
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'No s’ha pogut completar l’autenticació.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-lg bg-[#131924] border border-white/[0.1] overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <h2
            id="auth-modal-title"
            className="font-display text-base font-semibold text-[#E6EDF3]"
          >
            {mode === 'login' ? 'Iniciar sessió' : 'Crear compte'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tancar modal"
            className="p-1.5 rounded-md text-[#8B949E] hover:text-[#E6EDF3] hover:bg-[#1C2433] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-[#0D1117] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setInfoMessage(null);
              }}
              className={`py-2 text-xs font-medium rounded transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#1F293B] text-amber-400'
                  : 'text-[#8B949E] hover:text-[#E6EDF3]'
              }`}
            >
              Iniciar sessió
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
                setInfoMessage(null);
              }}
              className={`py-2 text-xs font-medium rounded transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#1F293B] text-amber-400'
                  : 'text-[#8B949E] hover:text-[#E6EDF3]'
              }`}
            >
              Registrar-se
            </button>
          </div>

          {!isSupabaseConfigured && (
            <div className="p-3 rounded-md bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 leading-relaxed">
              Cal definir <code className="font-mono">VITE_SUPABASE_URL</code> i{' '}
              <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> als Secrets de l&apos;aplicació per activar l&apos;autenticació i la base de dades.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium text-[#C9D1D9]"
              >
                Correu electrònic
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nom@exemple.com"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#0D1117] border border-white/[0.1] text-[#E6EDF3] placeholder:text-[#6E7681] focus:outline-none focus:border-amber-400 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-[#C9D1D9]"
              >
                Contrasenya
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                autoComplete={
                  mode === 'login' ? 'current-password' : 'new-password'
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínim 6 caràcters"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#0D1117] border border-white/[0.1] text-[#E6EDF3] placeholder:text-[#6E7681] focus:outline-none focus:border-amber-400 transition-colors"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-md bg-red-500/10 border border-red-500/30 text-xs text-red-300 leading-relaxed"
              >
                {error}
              </div>
            )}

            {infoMessage && (
              <div className="p-3 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 leading-relaxed">
                {infoMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !isSupabaseConfigured}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md bg-amber-400 text-[#0D1117] hover:bg-amber-300 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {mode === 'login' ? (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>{loading ? 'Iniciant sessió...' : 'Iniciar sessió'}</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>{loading ? 'Creant compte...' : 'Crear compte'}</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

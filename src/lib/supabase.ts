import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import {
  computeBounds,
  MAX_BOXES,
  MAX_GEMS,
  type MapDataPayload,
  type SubmittedMapRecord,
  type TileEntry,
} from '../types/map.ts';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const isSupabaseConfigured =
  supabaseUrl.length > 0 && supabaseAnonKey.length > 0;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export type SupabaseUser = User;

function requireClient(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Falta configurar VITE_SUPABASE_URL i VITE_SUPABASE_ANON_KEY a les variables d’entorn.',
    );
  }
  return supabase;
}

export async function fetchSubmittedMaps(): Promise<SubmittedMapRecord[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('mapes')
    .select(
      'id, user_id, creador, nom_mapa, numero_mapa, amplada, alcada, gemmes_count, caixes_count, dades_mapa, created_at',
    )
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(mapSupabaseError(error.message));
  }

  return (data ?? []) as SubmittedMapRecord[];
}

export async function insertSubmittedMap(params: {
  userId: string;
  creador: string;
  nomMapa: string;
  numeroMapa: number;
  tiles: TileEntry[];
}): Promise<SubmittedMapRecord> {
  const client = requireClient();
  const { userId, creador, nomMapa, numeroMapa, tiles } = params;

  let gemmesCount = 0;
  let caixesCount = 0;
  for (const t of tiles) {
    if (t.type === 'gem') gemmesCount++;
    else if (t.type === 'box') caixesCount++;
  }

  if (gemmesCount > MAX_GEMS) {
    throw new Error(`S’ha superat el màxim de ${MAX_GEMS} gemmes verdes.`);
  }
  if (caixesCount > MAX_BOXES) {
    throw new Error(`S’ha superat el màxim de ${MAX_BOXES} caixes taronges.`);
  }

  const bounds = computeBounds(tiles);
  const normalizedTiles = tiles.map((t) => ({
    x: t.x - bounds.minX,
    y: t.y - bounds.minY,
    type: t.type,
  }));

  const dadesMapa: MapDataPayload = {
    bounds,
    tiles,
    normalizedTiles,
  };

  const { data, error } = await client
    .from('mapes')
    .insert({
      user_id: userId,
      creador,
      nom_mapa: nomMapa,
      numero_mapa: numeroMapa,
      amplada: bounds.width,
      alcada: bounds.height,
      gemmes_count: gemmesCount,
      caixes_count: caixesCount,
      dades_mapa: dadesMapa,
    })
    .select(
      'id, user_id, creador, nom_mapa, numero_mapa, amplada, alcada, gemmes_count, caixes_count, dades_mapa, created_at',
    )
    .single();

  if (error || !data) {
    throw new Error(mapSupabaseError(error?.message ?? 'No s’ha pogut desar el mapa.'));
  }

  return data as SubmittedMapRecord;
}

export async function deleteSubmittedMap(id: number): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('mapes').delete().eq('id', id);
  if (error) {
    throw new Error(mapSupabaseError(error.message));
  }
}

export function mapSupabaseError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Correu electrònic o contrasenya incorrectes.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Cal confirmar el teu correu electrònic abans d’iniciar sessió.';
  }
  if (lower.includes('user already registered')) {
    return 'Aquest correu electrònic ja està registrat. Prova d’iniciar sessió.';
  }
  if (lower.includes('password should be at least')) {
    return 'La contrasenya ha de tenir almenys 6 caràcters.';
  }
  if (lower.includes('relation "public.mapes" does not exist') || lower.includes('could not find the table')) {
    return 'La taula «mapes» encara no existeix a Supabase. Executa l’script SQL de configuració primer.';
  }
  if (lower.includes('row-level security')) {
    return 'No tens permisos per realitzar aquesta acció a la taula «mapes».';
  }
  if (lower.includes('gemmes_count')) {
    return `El servidor ha rebutjat el mapa perquè supera les ${MAX_GEMS} gemmes permeses.`;
  }
  if (lower.includes('caixes_count')) {
    return `El servidor ha rebutjat el mapa perquè supera les ${MAX_BOXES} caixes permeses.`;
  }
  return message;
}

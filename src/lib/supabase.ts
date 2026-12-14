import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  computeBounds,
  MAX_BOXES,
  MAX_GEMS,
  MAX_GOALS,
  MAX_STARTS,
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

function requireClient(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'No s’ha pogut connectar amb la base de dades Supabase en aquest entorn.',
    );
  }
  return supabase;
}

export async function fetchSubmittedMaps(): Promise<SubmittedMapRecord[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('mapes')
    .select(
      'id, creador, nom_mapa, numero_mapa, amplada, alcada, gemmes_count, caixes_count, dades_mapa, created_at',
    )
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(mapSupabaseError(error.message));
  }

  return (data ?? []) as SubmittedMapRecord[];
}

export async function insertSubmittedMap(params: {
  creador: string;
  nomMapa: string;
  numeroMapa: number;
  tiles: TileEntry[];
}): Promise<SubmittedMapRecord> {
  const client = requireClient();
  const { creador, nomMapa, numeroMapa, tiles } = params;

  let gemmesCount = 0;
  let caixesCount = 0;
  let startsCount = 0;
  let goalsCount = 0;
  for (const t of tiles) {
    if (t.type === 'gem') gemmesCount++;
    else if (t.type === 'box') caixesCount++;
    else if (t.type === 'start') startsCount++;
    else if (t.type === 'goal') goalsCount++;
  }

  if (startsCount !== MAX_STARTS) {
    throw new Error(
      `El mapa ha de tenir exactament ${MAX_STARTS} punt d’inici turquesa (ara en té ${startsCount}).`,
    );
  }
  if (goalsCount !== MAX_GOALS) {
    throw new Error(
      `El mapa ha de tenir exactament ${MAX_GOALS} porta final groga (ara en té ${goalsCount}).`,
    );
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
      'id, creador, nom_mapa, numero_mapa, amplada, alcada, gemmes_count, caixes_count, dades_mapa, created_at',
    )
    .single();

  if (error || !data) {
    throw new Error(mapSupabaseError(error?.message ?? 'No s’ha pogut desar el mapa.'));
  }

  return data as SubmittedMapRecord;
}

export async function verifyAdminPasswordOnServer(password: string): Promise<string> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  const data = (await res.json()) as { token?: string; error?: string };
  if (!res.ok || !data.token) {
    throw new Error(data.error ?? 'Contrasenya incorrecta.');
  }
  return data.token;
}

export async function deleteSubmittedMapAsAdmin(
  id: number,
  adminToken: string,
): Promise<void> {
  const res = await fetch(`/api/maps/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${adminToken}`,
    },
  });
  const data = (await res.json()) as { ok?: boolean; error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? 'No s’ha pogut esborrar el mapa.');
  }
}

export function mapSupabaseError(message: string): string {
  const lower = message.toLowerCase();
  if (
    lower.includes('relation "public.mapes" does not exist') ||
    lower.includes('could not find the table')
  ) {
    return 'La taula «mapes» encara no existeix a Supabase. Executa l’script SQL de configuració primer.';
  }
  if (lower.includes('row-level security')) {
    return 'Les polítiques RLS de la taula «mapes» bloquegen aquesta operació sense sessió. Actualitza l’script SQL de Supabase.';
  }
  if (lower.includes('gemmes_count')) {
    return `El servidor ha rebutjat el mapa perquè supera les ${MAX_GEMS} gemmes permeses.`;
  }
  if (lower.includes('caixes_count')) {
    return `El servidor ha rebutjat el mapa perquè supera les ${MAX_BOXES} caixes permeses.`;
  }
  return message;
}

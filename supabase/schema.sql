-- Executa aquest script a l'Editor SQL de Supabase (SQL Editor -> New query)
-- Crea la taula `mapes`, les restriccions de límits i les polítiques RLS.

create table if not exists public.mapes (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  creador text not null check (char_length(trim(creador)) between 1 and 80),
  nom_mapa text not null check (char_length(trim(nom_mapa)) between 1 and 80),
  numero_mapa integer not null check (numero_mapa >= 1 and numero_mapa <= 99999),
  amplada integer not null check (amplada >= 0),
  alcada integer not null check (alcada >= 0),
  gemmes_count integer not null check (gemmes_count >= 0 and gemmes_count <= 24),
  caixes_count integer not null check (caixes_count >= 0 and caixes_count <= 6),
  dades_mapa jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.mapes enable row level security;

create policy "Usuaris autenticats poden veure tots els mapes"
  on public.mapes
  for select
  to authenticated
  using (true);

create policy "Usuaris autenticats poden inserir els seus mapes"
  on public.mapes
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Només el creador pot esborrar el seu mapa"
  on public.mapes
  for delete
  to authenticated
  using (auth.uid() = user_id);

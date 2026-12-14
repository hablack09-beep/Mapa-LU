-- Executa aquest script a l'Editor SQL de Supabase (SQL Editor -> New query)
-- Permet llegir, publicar i esborrar mapes a la taula `mapes` directament des de l'aplicació web.

create table if not exists public.mapes (
  id bigint generated always as identity primary key,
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

-- Si la taula ja existia amb `user_id NOT NULL`, fes-lo opcional per permetre enviaments sense login:
alter table public.mapes
  drop column if exists user_id;

alter table public.mapes enable row level security;

drop policy if exists "Usuaris autenticats poden veure tots els mapes" on public.mapes;
drop policy if exists "Usuaris autenticats poden inserir els seus mapes" on public.mapes;
drop policy if exists "Només el creador pot esborrar el seu mapa" on public.mapes;
drop policy if exists "Tothom pot veure tots els mapes" on public.mapes;
drop policy if exists "Tothom pot publicar nous mapes" on public.mapes;
drop policy if exists "Permetre esborrar mapes" on public.mapes;

create policy "Tothom pot veure tots els mapes"
  on public.mapes
  for select
  to anon, authenticated
  using (true);

create policy "Tothom pot publicar nous mapes"
  on public.mapes
  for insert
  to anon, authenticated
  with check (true);

create policy "Permetre esborrar mapes"
  on public.mapes
  for delete
  to anon, authenticated
  using (true);

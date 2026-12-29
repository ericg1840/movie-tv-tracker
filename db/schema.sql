-- Run once in the Neon SQL Editor, after enabling Auth and the Data API
-- (which creates the `anonymous` role used below).

create table if not exists public.titles (
  id uuid primary key default gen_random_uuid(),
  imdb_id text not null unique,
  title text not null,
  media_type text not null check (media_type in ('movie', 'series')),
  year text,
  poster_url text,
  plot text,
  director text,
  actors text,
  genre text,
  runtime text,
  imdb_rating text,
  rated text,
  released_on date,
  status text not null default 'want_to_watch'
    check (status in ('want_to_watch', 'watching', 'watched')),
  my_rating smallint check (my_rating between 1 and 10),
  notes text,
  added_at timestamptz not null default now(),
  watched_at timestamptz,
  watched_episodes jsonb not null default '{}'::jsonb
);

create index if not exists titles_status_idx on public.titles (status);
create index if not exists titles_released_on_idx on public.titles (released_on);

alter table public.titles enable row level security;

-- This app has no login (single-user, personal use), so the anonymous role
-- needs full access to this one table. Anyone who finds the two Neon URLs in
-- the site's JavaScript could read or write it: don't store anything sensitive.
drop policy if exists "anonymous full access" on public.titles;
create policy "anonymous full access"
  on public.titles
  for all
  to anonymous
  using (true)
  with check (true);

grant usage on schema public to anonymous;
grant select, insert, update, delete on public.titles to anonymous;

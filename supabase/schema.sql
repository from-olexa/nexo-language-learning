-- Korean Learning System — Supabase schema
-- Run this entire file once in your Supabase project:
--   Supabase Dashboard → SQL Editor → New query → paste → Run

-- ── Vocabulary entries ──────────────────────────────────────────────────────
create table if not exists vocab_entries (
  id               text primary key,
  user_id          uuid not null references auth.users(id) on delete cascade,
  type             text,
  subtype          text,
  parent_id        text,
  hangul           text,
  meaning          text,
  part_of_speech   text,
  formality        text,
  notes            text,
  tags             jsonb    default '[]',
  status           text     default 'new',
  srs_interval_days  real   default 0,
  srs_ease_factor    real   default 2.5,
  srs_repetitions    int    default 0,
  srs_next_due     timestamptz,
  last_reviewed    timestamptz,
  date_added       timestamptz,
  miss_count       int      default 0
);
alter table vocab_entries enable row level security;
create policy "users own vocab" on vocab_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ── Grammar patterns ────────────────────────────────────────────────────────
create table if not exists grammar_patterns (
  id               text primary key,
  user_id          uuid not null references auth.users(id) on delete cascade,
  pattern          text,
  meaning          text,
  type             text,
  level            text,
  notes            text,
  side_notes       text,
  conversation     jsonb default '[]',
  image_url        text,
  tags             jsonb default '[]',
  examples         jsonb default '[]',
  srs_interval_days  real,
  srs_ease_factor    real,
  srs_repetitions    int,
  srs_next_due     timestamptz,
  last_reviewed    timestamptz,
  date_added       timestamptz
);
alter table grammar_patterns enable row level security;
create policy "users own grammar" on grammar_patterns
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ── Songs ────────────────────────────────────────────────────────────────────
create table if not exists songs (
  id              text primary key,
  user_id         uuid not null references auth.users(id) on delete cascade,
  title           text,
  artist          text,
  level           text,
  tags            jsonb default '[]',
  lines           jsonb default '[]',
  progress_line   int   default -1,
  youtube_url     text,
  date_added      timestamptz
);
alter table songs enable row level security;
create policy "users own songs" on songs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ── Writing log ──────────────────────────────────────────────────────────────
create table if not exists writing_log (
  id          text primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  topic       text,
  korean      text,
  corrections jsonb default '[]',
  notes       text,
  tags        jsonb default '[]',
  date_added  timestamptz
);
alter table writing_log enable row level security;
create policy "users own writing" on writing_log
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ── User meta (key-value: streak, language, voice, etc.) ────────────────────
create table if not exists user_meta (
  user_id uuid not null references auth.users(id) on delete cascade,
  key     text not null,
  value   text,
  primary key (user_id, key)
);
alter table user_meta enable row level security;
create policy "users own meta" on user_meta
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- PixelSite ($PIXELSITE) — Supabase Postgres Schema & Security Policies
-- Safe for Supabase Free Tier (Postgres 15+ with strict RLS)
-- ============================================================================

create table if not exists public.players (
  id text primary key,
  name text unique not null,
  generated boolean not null default true,
  secret_hash text not null,
  salt text not null,
  joined_at bigint not null,
  streak integer not null default 1,
  badges jsonb not null default '[]'::jsonb
);

create table if not exists public.crews (
  id text primary key,
  name text not null,
  code text unique not null,
  created_by text not null references public.players(id) on delete cascade,
  members jsonb not null default '[]'::jsonb,
  created_at bigint not null
);

create table if not exists public.coins (
  mint text primary key,
  slug text unique not null,
  name text not null,
  ticker text not null,
  description text not null default '',
  image_url text not null,
  kind text not null check (kind in ('template', 'custom', 'own')),
  template text,
  ai_model text not null,
  built_by text not null,
  started_from text,
  creator_wallet text not null,
  creator_share_bps integer not null default 0,
  game_link text,
  poster_url text not null,
  market_cap_usd_micro bigint not null default 0,
  plays integer not null default 0,
  version integer not null default 1,
  lifetime_fees_usd_micro bigint not null default 0,
  platform_fees_usd_micro bigint not null default 0,
  budget_usd_micro bigint not null default 0,
  budget_state text not null default 'asleep',
  fee_routing_verified boolean not null default true,
  is_showcase boolean not null default false,
  official boolean not null default false,
  scoring jsonb not null default '{"unit":"points","how":"The score on the game-over screen of a free run."}'::jsonb,
  game_kb integer not null default 28,
  notes jsonb not null default '[]'::jsonb,
  created_at bigint not null
);

create table if not exists public.game_versions (
  id text primary key,
  coin_mint text not null references public.coins(mint) on delete cascade,
  version integer not null,
  title text not null,
  summary text not null,
  html_content text not null,
  fps numeric(5,1) not null default 58.0,
  built_by text not null,
  created_at bigint not null,
  unique (coin_mint, version)
);

create table if not exists public.suggestions (
  id text primary key,
  coin_mint text not null references public.coins(mint) on delete cascade,
  wallet text not null,
  text text not null,
  votes integer not null default 1,
  voters jsonb not null default '[]'::jsonb,
  built boolean not null default false,
  created_at bigint not null
);

create table if not exists public.polls (
  id text primary key,
  coin_mint text not null references public.coins(mint) on delete cascade,
  status text not null check (status in ('open', 'building', 'completed', 'failed')),
  options jsonb not null default '[]'::jsonb,
  votes_map jsonb not null default '{}'::jsonb,
  winner_index integer,
  result_version integer,
  build_log jsonb not null default '[]'::jsonb,
  opens_at bigint not null,
  closes_at bigint not null
);

create table if not exists public.runs (
  id text primary key,
  coin_mint text not null,
  player_id text not null,
  vs_score_id text,
  started_at bigint not null,
  completed boolean not null default false
);

create table if not exists public.scores (
  id text primary key,
  run_id text unique not null,
  coin_mint text not null,
  player_id text not null,
  player_name text not null,
  score integer not null check (score >= 0 and score <= 999999999),
  vs_score_id text,
  created_at bigint not null
);

create table if not exists public.events (
  id text primary key,
  coin_mint text not null,
  text text not null,
  created_at bigint not null
);

create table if not exists public.custom_orders (
  id text primary key,
  creator_wallet text not null,
  name text not null,
  ticker text not null,
  description text not null default '',
  image_url text not null,
  prompt text not null,
  ai_model text not null,
  price_lamports bigint not null,
  payment_sig text unique,
  status text not null default 'pending_payment',
  revisions_left integer not null default 2,
  preview_html text,
  created_at bigint not null
);

create index if not exists idx_scores_coin_created on public.scores(coin_mint, created_at desc);
create index if not exists idx_scores_player on public.scores(player_name, created_at desc);
create index if not exists idx_events_created on public.events(created_at desc);
create index if not exists idx_suggestions_coin on public.suggestions(coin_mint, votes desc, created_at desc);
create index if not exists idx_polls_coin on public.polls(coin_mint, opens_at desc);

-- Enable Row Level Security across all exposed tables
alter table public.players enable row level security;
alter table public.crews enable row level security;
alter table public.coins enable row level security;
alter table public.game_versions enable row level security;
alter table public.suggestions enable row level security;
alter table public.polls enable row level security;
alter table public.runs enable row level security;
alter table public.scores enable row level security;
alter table public.events enable row level security;
alter table public.custom_orders enable row level security;

-- Public read-only policies for non-sensitive arcade data (all writes go via Next.js server routes using service_role)
create policy "Public read coins" on public.coins for select to anon, authenticated using (true);
create policy "Public read versions" on public.game_versions for select to anon, authenticated using (true);
create policy "Public read suggestions" on public.suggestions for select to anon, authenticated using (true);
create policy "Public read polls" on public.polls for select to anon, authenticated using (true);
create policy "Public read scores" on public.scores for select to anon, authenticated using (true);
create policy "Public read events" on public.events for select to anon, authenticated using (true);

-- Storage bucket for coin pictures & game bundles
insert into storage.buckets (id, name, public)
values ('pixelsite-assets', 'pixelsite-assets', true)
on conflict (id) do nothing;

create policy "Public read pixelsite assets"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'pixelsite-assets');

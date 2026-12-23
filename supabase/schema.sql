-- Lampwright online: accounts, one save per player, best scores, and who may meet in a room.
-- Paste the whole file into the Supabase SQL editor and run it. It is safe to run again.
--
-- Rules of the house
--   * Tables are closed. The browser only ever calls the functions at the bottom, and each one checks its caller.
--   * Rows do not pile up: one profile and one save per player, one score per player per board.
--   * Limits use the row's own timestamp, so being careful costs no extra table and no extra write.
--   * Fights, chat and voice go straight from player to player and never come here.

-- ------------------------------------------------------------ tables
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 2 and 16),
  created_at timestamptz not null default now(),
  named_at   timestamptz not null default '-infinity'
);

create table if not exists public.saves (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  rev        integer not null default 1,
  data       jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);

-- a new leaderboard is a new row here, not a new table. best: -1 the lowest wins (a time), 1 the highest wins
create table if not exists public.boards (
  id   smallint primary key,
  key  text not null unique,
  best smallint not null check (best in (-1, 1)),
  low  integer not null,
  high integer not null
);

-- rank is the value turned so that smaller is always better: one index serves every board
create table if not exists public.scores (
  board      smallint not null references public.boards (id) on delete cascade,
  coop       boolean not null,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  value      integer not null,
  rank       integer not null,
  hero       text not null check (hero ~ '^[a-z]{2,12}$'),
  updated_at timestamptz not null default now(),
  primary key (board, coop, user_id)
);
create index if not exists scores_top on public.scores (board, coop, rank, updated_at);
create index if not exists scores_user on public.scores (user_id);

-- times are in tenths of a second
insert into public.boards (id, key, best, low, high) values
  (1,  'run_easy',         -1, 3000, 360000),
  (2,  'run_med',          -1, 3000, 360000),
  (3,  'run_hard',         -1, 3000, 360000),
  (4,  'run_hell',         -1, 3000, 360000),
  (10, 'climb_short_easy', -1, 300, 360000),
  (11, 'climb_short_med',  -1, 300, 360000),
  (12, 'climb_short_hard', -1, 300, 360000),
  (13, 'climb_short_hell', -1, 300, 360000),
  (20, 'climb_full_easy',  -1, 900, 360000),
  (21, 'climb_full_med',   -1, 900, 360000),
  (22, 'climb_full_hard',  -1, 900, 360000),
  (23, 'climb_full_hell',  -1, 900, 360000),
  (30, 'endless',           1, 1, 999),
  (40, 'kills',             1, 1, 10000000),
  (41, 'wins',              1, 1, 100000)
on conflict (id) do update
  set key = excluded.key, best = excluded.best, low = excluded.low, high = excluded.high;

-- ------------------------------------------------------------ the tables are closed to browsers
alter table public.profiles enable row level security;
alter table public.saves    enable row level security;
alter table public.boards   enable row level security;
alter table public.scores   enable row level security;
revoke all on public.profiles, public.saves, public.boards, public.scores from anon, authenticated;

-- ------------------------------------------------------------ helpers
create or replace function public.caller() returns uuid
language plpgsql stable set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'sign in first' using errcode = '28000'; end if;
  return me;
end $$;

-- ------------------------------------------------------------ what the browser may call
-- who am I. Makes the profile on the first visit
create or replace function public.hello() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := public.caller(); p public.profiles;
begin
  select * into p from public.profiles where id = me;
  if not found then
    insert into public.profiles (id, name) values (me, 'Lamp ' || upper(substr(md5(me::text), 1, 5)))
    on conflict (id) do nothing;
    select * into p from public.profiles where id = me;
  end if;
  return jsonb_build_object('id', p.id, 'name', p.name);
end $$;

create or replace function public.set_name(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := public.caller(); n text := btrim(regexp_replace(coalesce(left(p_name, 64), ''), '\s+', ' ', 'g'));
begin
  if n !~ '^[[:alnum:]_ -]{2,16}$' then return jsonb_build_object('ok', false, 'why', 'name'); end if;
  update public.profiles set name = n, named_at = now()
    where id = me and named_at < now() - interval '30 seconds';
  if not found then return jsonb_build_object('ok', false, 'why', 'wait'); end if;
  return jsonb_build_object('ok', true, 'name', n);
end $$;

create or replace function public.load_save() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('rev', s.rev, 'data', s.data, 'at', s.updated_at)
  from public.saves s where s.user_id = public.caller()
$$;

-- p_base is the cloud revision this device last saw. If another device has saved since, nothing is overwritten
-- unless the player has said so (p_force)
create or replace function public.put_save(p_base integer, p_data jsonb, p_force boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := public.caller(); s public.saves; r integer;
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 65536 then
    return jsonb_build_object('ok', false, 'why', 'size');
  end if;
  select * into s from public.saves where user_id = me for update;
  if not found then
    insert into public.saves (user_id, data) values (me, p_data)
    on conflict (user_id) do nothing returning rev into r;
    if r is null then return jsonb_build_object('ok', false, 'why', 'wait'); end if;
    return jsonb_build_object('ok', true, 'rev', r);
  end if;
  if s.rev is distinct from p_base and not coalesce(p_force, false) then
    return jsonb_build_object('ok', false, 'why', 'newer', 'rev', s.rev);
  end if;
  if s.updated_at > now() - interval '8 seconds' then
    return jsonb_build_object('ok', false, 'why', 'wait');
  end if;
  update public.saves set data = p_data, rev = s.rev + 1, updated_at = now() where user_id = me;
  return jsonb_build_object('ok', true, 'rev', s.rev + 1);
end $$;

-- keeps only a player's best. A score that is no better writes nothing
create or replace function public.put_score(p_board text, p_coop boolean, p_value integer, p_hero text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := public.caller(); b public.boards; n integer;
begin
  select * into b from public.boards where key = p_board;
  if not found or p_value is null or p_value < b.low or p_value > b.high
     or p_coop is null or coalesce(p_hero, '') !~ '^[a-z]{2,12}$' then
    return jsonb_build_object('ok', false, 'why', 'score');
  end if;
  insert into public.scores as s (board, coop, user_id, value, rank, hero)
  values (b.id, p_coop, me, p_value, -b.best * p_value, p_hero)
  on conflict (board, coop, user_id) do update
    set value = excluded.value, rank = excluded.rank, hero = excluded.hero, updated_at = now()
    where excluded.rank < s.rank and s.updated_at < now() - interval '10 seconds';
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'best', n > 0);
end $$;

-- the first 50 of a board, and where the caller stands
create or replace function public.top_scores(p_board text, p_coop boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  with b as (select id from public.boards where key = p_board),
  mine as (
    select s.* from public.scores s
    where s.board = (select id from b) and s.coop = p_coop and s.user_id = auth.uid()
  )
  select jsonb_build_object(
    'top', coalesce((
      select jsonb_agg(jsonb_build_object('name', t.name, 'value', t.value, 'hero', t.hero, 'me', t.me))
      from (
        select p.name, s.value, s.hero, s.user_id is not distinct from auth.uid() as me
        from public.scores s join public.profiles p on p.id = s.user_id
        where s.board = (select id from b) and s.coop = p_coop
        order by s.rank, s.updated_at limit 50
      ) t), '[]'::jsonb),
    'mine', (
      select jsonb_build_object('value', m.value, 'place', 1 + (
        select count(*) from (
          select 1 from public.scores s
          where s.board = m.board and s.coop = m.coop and (s.rank, s.updated_at) < (m.rank, m.updated_at)
          limit 9999
        ) q))
      from mine m)
  )
$$;

-- every trace of the caller: profile, save and scores go with the account
create or replace function public.delete_me() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := public.caller();
begin
  delete from auth.users where id = me;
end $$;

-- new functions are open to everybody by default, so close them and then open them one by one
revoke all on function
  public.caller(), public.hello(), public.set_name(text), public.load_save(),
  public.put_save(integer, jsonb, boolean), public.put_score(text, boolean, integer, text),
  public.top_scores(text, boolean), public.delete_me()
from public, anon, authenticated;
grant execute on function
  public.hello(), public.set_name(text), public.load_save(),
  public.put_save(integer, jsonb, boolean), public.put_score(text, boolean, integer, text),
  public.top_scores(text, boolean), public.delete_me()
to authenticated;

-- ------------------------------------------------------------ rooms
-- A room is a private Realtime channel named after its code. It only carries the few messages two browsers need
-- to find each other. Signed-in players only, and only on names that look like a room.
drop policy if exists "rooms: listen" on realtime.messages;
create policy "rooms: listen" on realtime.messages for select to authenticated
  using ((select realtime.topic()) ~ '^room:[A-HJ-NP-Z2-9]{6}$' and extension = 'broadcast');
drop policy if exists "rooms: speak" on realtime.messages;
create policy "rooms: speak" on realtime.messages for insert to authenticated
  with check ((select realtime.topic()) ~ '^room:[A-HJ-NP-Z2-9]{6}$' and extension = 'broadcast');

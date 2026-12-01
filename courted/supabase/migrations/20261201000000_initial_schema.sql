-- =============================================================================
-- Courted: initial database schema
--
-- Security model (see CLAUDE.md, "Security first. This is a dating app."):
--   * Row level security is ON for every table.
--   * The full profiles table is readable only by its owner. Other users only
--     ever see a safe public view through functions that return name, AGE (not
--     birthday), level, clubs, rounded DISTANCE (not location) and photos.
--   * Instagram is only returned to people you have matched with.
--   * Phone numbers and emails live in auth.users and are never exposed.
--   * Ratings, levels, verification, bans and admin flags can only be changed
--     by the server (security definer functions), never from the phone.
--   * Matches, results and level changes are decided on the server.
-- =============================================================================

create extension if not exists postgis with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- -----------------------------------------------------------------------------
-- Types
-- -----------------------------------------------------------------------------
create type public.padel_level as enum ('beginner', 'improver', 'intermediate', 'advanced');
create type public.gender as enum ('man', 'woman', 'nonbinary');
create type public.meet_pref as enum ('men', 'women', 'everyone');
create type public.game_mode as enum ('solo', 'doubles');
create type public.game_status as enum ('pending', 'countered', 'accepted', 'booked', 'cancelled');
create type public.result_state as enum ('awaiting', 'confirmed', 'disputed');

-- -----------------------------------------------------------------------------
-- Launch locations ("hubs"). Players only ever see people in their own hub.
-- -----------------------------------------------------------------------------
create table public.hubs (
  id text primary key,
  name text not null,
  centre extensions.geography(point, 4326) not null,
  radius_km int not null default 60
);

insert into public.hubs (id, name, centre) values
  ('samui', 'Koh Samui', extensions.st_setsrid(extensions.st_makepoint(100.013, 9.512), 4326)::extensions.geography),
  ('canggu', 'Canggu, Bali', extensions.st_setsrid(extensions.st_makepoint(115.138, -8.649), 4326)::extensions.geography);

-- -----------------------------------------------------------------------------
-- Profiles (one row per user, readable ONLY by the owner)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 20),
  birthdate date not null,
  gender public.gender,
  meet public.meet_pref,
  level public.padel_level not null default 'beginner',
  -- Hidden skill score. Only server functions may change these.
  rating int not null default 800,
  games_played int not null default 0,
  hub_id text references public.hubs (id),
  position extensions.geography(point, 4326), -- exact location: NEVER returned to others
  home_clubs text[] not null default '{}',
  availability text[] not null default '{}',
  in_town_until date,
  next_stop text check (char_length(next_stop) <= 60),
  bio text not null default '' check (char_length(bio) <= 240),
  instagram text check (instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  verified boolean not null default false,
  banned boolean not null default false,
  is_admin boolean not null default false,
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_position_idx on public.profiles using gist (position);
create index profiles_hub_idx on public.profiles (hub_id) where onboarded and not banned;

-- 18+ only, enforced on the server (the app checks too, but the app can be bypassed).
create function public.enforce_adult() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.birthdate > (current_date - interval '18 years') then
    raise exception 'You need to be 18 or over to use Courted' using errcode = 'check_violation';
  end if;
  if new.birthdate < (current_date - interval '100 years') then
    raise exception 'Invalid date of birth' using errcode = 'check_violation';
  end if;
  return new;
end $$;

create trigger profiles_adult before insert on public.profiles
  for each row execute function public.enforce_adult();

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- Photos (files live in the private "photos" storage bucket)
-- -----------------------------------------------------------------------------
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  path text not null, -- storage path: <user_id>/<file>
  position smallint not null check (position between 0 and 5),
  created_at timestamptz not null default now(),
  unique (user_id, position),
  check (split_part(path, '/', 1) = user_id::text)
);

-- -----------------------------------------------------------------------------
-- Clubs (with how they take bookings)
-- -----------------------------------------------------------------------------
create table public.clubs (
  id uuid primary key default gen_random_uuid(),
  hub_id text not null references public.hubs (id),
  name text not null,
  area text not null default '',
  playtomic_url text,
  website text,
  whatsapp text check (whatsapp ~ '^[0-9]{6,15}$'),
  phone text check (phone ~ '^[0-9]{6,15}$'),
  unique (hub_id, name)
);

-- -----------------------------------------------------------------------------
-- Swipes, matches, blocks, reports
-- -----------------------------------------------------------------------------
create table public.swipes (
  swiper uuid not null references public.profiles (id) on delete cascade,
  swipee uuid not null references public.profiles (id) on delete cascade,
  liked boolean not null,
  created_at timestamptz not null default now(),
  primary key (swiper, swipee),
  check (swiper <> swipee)
);
create index swipes_swipee_idx on public.swipes (swipee) where liked;

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  couples_open_a boolean not null default false,
  couples_open_b boolean not null default false,
  created_at timestamptz not null default now(),
  unmatched_at timestamptz,
  check (user_a < user_b),
  unique (user_a, user_b)
);

create table public.blocks (
  blocker uuid not null references public.profiles (id) on delete cascade,
  blocked uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null references public.profiles (id) on delete cascade,
  reported uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (char_length(reason) between 2 and 60),
  details text check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  reviewed_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  check (reporter <> reported)
);

-- -----------------------------------------------------------------------------
-- Chat
-- -----------------------------------------------------------------------------
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  sender_id uuid references public.profiles (id) on delete set null, -- null = system message
  kind text not null default 'text' check (kind in ('text', 'system', 'game')),
  body text not null check (char_length(body) between 1 and 1000),
  game_id uuid,
  created_at timestamptz not null default now()
);
create index messages_match_idx on public.messages (match_id, created_at);

-- -----------------------------------------------------------------------------
-- Games, results, couples invites, notifications
-- -----------------------------------------------------------------------------
create table public.games (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  proposed_by uuid not null references public.profiles (id) on delete cascade,
  club_id uuid not null references public.clubs (id),
  starts_at timestamptz not null,
  mode public.game_mode not null default 'solo',
  friendly boolean not null default false,
  status public.game_status not null default 'pending',
  booked_by uuid references public.profiles (id),
  replaces uuid references public.games (id),
  created_at timestamptz not null default now()
);
create index games_match_idx on public.games (match_id);

alter table public.messages
  add constraint messages_game_fk foreign key (game_id) references public.games (id) on delete cascade;

create table public.game_results (
  game_id uuid primary key references public.games (id) on delete cascade,
  claimed_by uuid not null references public.profiles (id) on delete cascade,
  outcome text not null check (outcome in ('won', 'lost')), -- from the claimer's point of view
  claimed_at timestamptz not null default now(),
  state public.result_state not null default 'awaiting',
  reminded_at timestamptz,
  resolved_at timestamptz,
  rating_change_a int, -- for matches.user_a
  rating_change_b int  -- for matches.user_b
);

create table public.couples_invites (
  id uuid primary key default gen_random_uuid(),
  from_match uuid not null references public.matches (id) on delete cascade,
  to_match uuid not null references public.matches (id) on delete cascade,
  status text not null default 'sent' check (status in ('sent', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  check (from_match <> to_match),
  unique (from_match, to_match)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null, -- match, message, game_invite, result_check, result_claim, result_reminder, level_up
  payload jsonb not null default '{}',
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

-- =============================================================================
-- Helper functions (security definer = run with server rights, carefully scoped)
-- =============================================================================

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false);
$$;

create function public.is_blocked_between(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a)
  );
$$;

create function public.is_match_member(m uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from matches
    where id = m and unmatched_at is null and auth.uid() in (user_a, user_b)
  );
$$;

create function public.are_matched(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from matches
    where user_a = least(a, b) and user_b = greatest(a, b) and unmatched_at is null
  );
$$;

-- Can the current user see this person at all (card, photos)?
create function public.can_view_profile(target uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select target = auth.uid() or exists (
    select 1
    from profiles me, profiles them
    where me.id = auth.uid() and them.id = target
      and not me.banned and not them.banned and them.onboarded
      and not public.is_blocked_between(me.id, them.id)
      and (me.hub_id = them.hub_id or public.are_matched(me.id, them.id))
  );
$$;

create function public.age_of(d date) returns int
language sql immutable as $$ select date_part('year', age(d))::int $$;

-- Rating rules (same as the app's demo): Elo, faster for the first 10 games.
create function public.level_for(r int) returns public.padel_level
language sql immutable as $$
  select case when r >= 1300 then 'advanced'::padel_level
              when r >= 1100 then 'intermediate'::padel_level
              when r >= 900 then 'improver'::padel_level
              else 'beginner'::padel_level end;
$$;

create function public.start_rating(l public.padel_level) returns int
language sql immutable as $$
  select case l when 'beginner' then 800 when 'improver' then 1000
                when 'intermediate' then 1200 else 1400 end;
$$;

create function public.new_rating(mine int, theirs int, won boolean, played int) returns int
language sql immutable as $$
  select round(mine + (case when played < 10 then 64 else 24 end)
               * ((case when won then 1 else 0 end) - 1.0 / (1 + power(10, (theirs - mine) / 400.0))))::int;
$$;

-- =============================================================================
-- Row level security
-- =============================================================================
alter table public.hubs enable row level security;
alter table public.profiles enable row level security;
alter table public.photos enable row level security;
alter table public.clubs enable row level security;
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.messages enable row level security;
alter table public.games enable row level security;
alter table public.game_results enable row level security;
alter table public.couples_invites enable row level security;
alter table public.notifications enable row level security;

-- Nothing is open to signed out visitors.
revoke all on all tables in schema public from anon;

-- Start from zero for signed in users too, then grant only what is needed.
revoke all on all tables in schema public from authenticated;

-- hubs, clubs: readable by signed in users, admins manage clubs
grant select on public.hubs, public.clubs to authenticated;
create policy hubs_read on public.hubs for select to authenticated using (true);
create policy clubs_read on public.clubs for select to authenticated using (true);
grant insert, update, delete on public.clubs to authenticated;
create policy clubs_admin_write on public.clubs for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- profiles: owner only. Sensitive columns cannot be written from the phone.
grant select, insert on public.profiles to authenticated;
grant update (name, gender, meet, home_clubs, availability, in_town_until, next_stop, bio, instagram, onboarded)
  on public.profiles to authenticated;
create policy profiles_owner_read on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_owner_insert on public.profiles for insert to authenticated
  with check (id = auth.uid() and not verified and not banned and not is_admin and games_played = 0);
create policy profiles_owner_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- On insert the starting rating always comes from the chosen level, whatever the phone sent.
create function public.profiles_set_start_rating() returns trigger
language plpgsql set search_path = public as $$
begin
  new.rating := public.start_rating(new.level);
  new.games_played := 0;
  new.verified := false;
  new.banned := false;
  new.is_admin := false;
  return new;
end $$;
create trigger profiles_start_rating before insert on public.profiles
  for each row execute function public.profiles_set_start_rating();

-- photos: owner manages; others see photos of people they are allowed to see
grant select, insert, delete on public.photos to authenticated;
create policy photos_read on public.photos for select to authenticated using (public.can_view_profile(user_id));
create policy photos_owner_insert on public.photos for insert to authenticated with check (user_id = auth.uid());
create policy photos_owner_delete on public.photos for delete to authenticated using (user_id = auth.uid());

-- swipes: you can only swipe as yourself, on people you are allowed to see
grant select, insert on public.swipes to authenticated;
create policy swipes_own_read on public.swipes for select to authenticated using (swiper = auth.uid());
create policy swipes_own_insert on public.swipes for insert to authenticated
  with check (swiper = auth.uid() and public.can_view_profile(swipee) and swipee <> auth.uid());

-- matches: members only, changed through functions
grant select on public.matches to authenticated;
create policy matches_member_read on public.matches for select to authenticated
  using (auth.uid() in (user_a, user_b) and unmatched_at is null);

-- blocks: your own list
grant select, insert, delete on public.blocks to authenticated;
create policy blocks_own_read on public.blocks for select to authenticated using (blocker = auth.uid());
create policy blocks_own_insert on public.blocks for insert to authenticated with check (blocker = auth.uid());
create policy blocks_own_delete on public.blocks for delete to authenticated using (blocker = auth.uid());

-- reports: anyone can file; only admins can read or action them
grant select, insert, update on public.reports to authenticated;
create policy reports_insert on public.reports for insert to authenticated
  with check (reporter = auth.uid() and status = 'open' and reviewed_by is null);
create policy reports_admin_read on public.reports for select to authenticated using (public.is_admin());
create policy reports_admin_update on public.reports for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- messages: match members read; you can only send plain text as yourself
grant select, insert on public.messages to authenticated;
create policy messages_member_read on public.messages for select to authenticated
  using (public.is_match_member(match_id));
create policy messages_member_send on public.messages for insert to authenticated
  with check (public.is_match_member(match_id) and sender_id = auth.uid() and kind = 'text' and game_id is null);

-- games: members read; proposals go through propose_game()
grant select on public.games to authenticated;
create policy games_member_read on public.games for select to authenticated using (public.is_match_member(match_id));

-- results: members read; changes go through claim_result() / answer_result()
grant select on public.game_results to authenticated;
create policy results_member_read on public.game_results for select to authenticated
  using (exists (select 1 from games g where g.id = game_id and public.is_match_member(g.match_id)));

-- couples invites: either couple can see; changes go through functions
grant select on public.couples_invites to authenticated;
create policy couples_read on public.couples_invites for select to authenticated
  using (public.is_match_member(from_match) or public.is_match_member(to_match));

-- notifications: your own, you can mark them read
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
create policy notifications_own_read on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_own_update on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- =============================================================================
-- Server logic
-- =============================================================================

-- Mutual like => match (runs on the server, the phone can't fake it).
create function public.on_swipe() returns trigger
language plpgsql security definer set search_path = public as $$
declare m_id uuid;
begin
  if new.liked and exists (
    select 1 from swipes where swiper = new.swipee and swipee = new.swiper and liked
  ) then
    insert into matches (user_a, user_b)
    values (least(new.swiper, new.swipee), greatest(new.swiper, new.swipee))
    on conflict (user_a, user_b) do update set unmatched_at = null
    returning id into m_id;
    insert into notifications (user_id, kind, payload)
    values (new.swiper, 'match', jsonb_build_object('match_id', m_id)),
           (new.swipee, 'match', jsonb_build_object('match_id', m_id));
  end if;
  return new;
end $$;
create trigger swipes_match after insert on public.swipes for each row execute function public.on_swipe();

-- Undo your last swipe (within 10 minutes). Removes a match it created if nobody has messaged.
create function public.undo_last_swipe() returns uuid
language plpgsql security definer set search_path = public as $$
declare s record;
begin
  select * into s from swipes where swiper = auth.uid() order by created_at desc limit 1;
  if s is null or s.created_at < now() - interval '10 minutes' then
    return null;
  end if;
  delete from matches m
   where m.user_a = least(s.swiper, s.swipee) and m.user_b = greatest(s.swiper, s.swipee)
     and m.created_at >= s.created_at
     and not exists (select 1 from messages where match_id = m.id and kind <> 'system');
  delete from swipes where swiper = s.swiper and swipee = s.swipee;
  return s.swipee;
end $$;

-- Set where I am. The server picks the hub, so nobody in Samui can browse Bali.
create function public.set_my_location(lat double precision, lng double precision) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare pt geography := st_setsrid(st_makepoint(lng, lat), 4326)::geography;
        hub text;
begin
  select id into hub from hubs where st_dwithin(centre, pt, radius_km * 1000)
   order by st_distance(centre, pt) limit 1;
  if hub is null then
    raise exception 'Courted is not live where you are yet';
  end if;
  update profiles set position = pt, hub_id = hub where id = auth.uid();
  return hub;
end $$;

-- The swipe deck. Returns only safe public fields: age not birthday, rounded miles not location.
create function public.discover(
  max_miles int default 10,
  min_age int default 18,
  max_age int default 99,
  levels public.padel_level[] default null,
  same_dates boolean default false
) returns table (
  id uuid, name text, age int, gender public.gender, bio text, level public.padel_level,
  distance_mi int, home_clubs text[], availability text[], in_town_until date, verified boolean, photo_paths text[]
)
language sql stable security definer set search_path = public, extensions as $$
  select p.id, p.name, public.age_of(p.birthdate), p.gender, p.bio, p.level,
         greatest(1, round(st_distance(p.position, me.position) / 1609.34))::int,
         p.home_clubs, p.availability, p.in_town_until, p.verified,
         array(select ph.path from photos ph where ph.user_id = p.id order by ph.position)
  from profiles me
  join profiles p on p.hub_id = me.hub_id and p.id <> me.id
  where me.id = auth.uid() and not me.banned and me.position is not null
    and p.onboarded and not p.banned and p.position is not null
    and st_dwithin(p.position, me.position, least(greatest(max_miles, 1), 50) * 1609.34)
    and public.age_of(p.birthdate) between greatest(min_age, 18) and max_age
    and (levels is null or p.level = any (levels))
    and (me.meet is null or me.meet = 'everyone'
         or (me.meet = 'men' and p.gender = 'man') or (me.meet = 'women' and p.gender = 'woman'))
    and (p.meet is null or p.meet = 'everyone'
         or (p.meet = 'men' and me.gender = 'man') or (p.meet = 'women' and me.gender = 'woman'))
    and (not same_dates or p.in_town_until is null or p.in_town_until >= current_date + 3)
    and not exists (select 1 from swipes s where s.swiper = me.id and s.swipee = p.id)
    and not public.is_blocked_between(me.id, p.id)
  order by st_distance(p.position, me.position)
  limit 50;
$$;

-- A matched person's profile, including Instagram (matches only).
create function public.match_profile(m uuid) returns table (
  id uuid, name text, age int, bio text, level public.padel_level, home_clubs text[],
  in_town_until date, verified boolean, instagram text, photo_paths text[]
)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, public.age_of(p.birthdate), p.bio, p.level, p.home_clubs,
         p.in_town_until, p.verified, p.instagram,
         array(select ph.path from photos ph where ph.user_id = p.id order by ph.position)
  from matches mt
  join profiles p on p.id = case when mt.user_a = auth.uid() then mt.user_b else mt.user_a end
  where mt.id = m and mt.unmatched_at is null and auth.uid() in (mt.user_a, mt.user_b)
    and not p.banned;
$$;

create function public.other_member(m uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select case when user_a = auth.uid() then user_b else user_a end
  from matches where id = m and auth.uid() in (user_a, user_b);
$$;

create function public.unmatch(m uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_match_member(m) then raise exception 'Not your match'; end if;
  update matches set unmatched_at = now() where id = m;
end $$;

create function public.set_couples_open(m uuid, open boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_match_member(m) then raise exception 'Not your match'; end if;
  update matches
     set couples_open_a = case when user_a = auth.uid() then open else couples_open_a end,
         couples_open_b = case when user_b = auth.uid() then open else couples_open_b end
   where id = m;
end $$;

-- Blocking also ends any match between you.
create function public.on_block() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update matches set unmatched_at = now()
   where user_a = least(new.blocker, new.blocked) and user_b = greatest(new.blocker, new.blocked)
     and unmatched_at is null;
  return new;
end $$;
create trigger blocks_unmatch after insert on public.blocks for each row execute function public.on_block();

-- ---- Games ------------------------------------------------------------------

create function public.propose_game(
  m uuid, club uuid, starts timestamptz, game_mode public.game_mode, is_friendly boolean, counter_of uuid default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare g_id uuid;
begin
  if not public.is_match_member(m) then raise exception 'Not your match'; end if;
  if starts < now() then raise exception 'Pick a time in the future'; end if;
  if counter_of is not null then
    update games set status = 'countered'
     where id = counter_of and match_id = m and status = 'pending' and proposed_by <> auth.uid();
    if not found then raise exception 'That invite can no longer be changed'; end if;
  end if;
  insert into games (match_id, proposed_by, club_id, starts_at, mode, friendly, replaces)
  values (m, auth.uid(), club, starts, game_mode, is_friendly, counter_of)
  returning id into g_id;
  insert into messages (match_id, sender_id, kind, body, game_id)
  values (m, auth.uid(), 'game', 'Proposed a game', g_id);
  insert into notifications (user_id, kind, payload)
  values (public.other_member(m), 'game_invite', jsonb_build_object('game_id', g_id, 'match_id', m));
  return g_id;
end $$;

-- The invited person accepts (or declines by countering with propose_game).
create function public.accept_game(g uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update games set status = 'accepted'
   where id = g and status = 'pending' and proposed_by <> auth.uid() and public.is_match_member(match_id);
  if not found then raise exception 'That invite can no longer be accepted'; end if;
end $$;

-- Either player taps "I booked it": the game is confirmed for both.
create function public.mark_booked(g uuid) returns void
language plpgsql security definer set search_path = public as $$
declare m uuid;
begin
  update games set status = 'booked', booked_by = auth.uid()
   where id = g and status = 'accepted' and public.is_match_member(match_id)
   returning match_id into m;
  if not found then raise exception 'That game is not ready to book'; end if;
  insert into messages (match_id, kind, body, game_id)
  values (m, 'system', 'Court booked. It''s confirmed for both of you.', g);
end $$;

-- ---- Results and levels ---------------------------------------------------

-- "We won" / "We lost": from 2 hours after the start.
create function public.claim_result(g uuid, result text) returns void
language plpgsql security definer set search_path = public as $$
declare gm games;
begin
  select * into gm from games where id = g;
  if gm is null or not public.is_match_member(gm.match_id) then raise exception 'Not your game'; end if;
  if gm.status <> 'booked' then raise exception 'Only booked games have results'; end if;
  if now() < gm.starts_at + interval '2 hours' then raise exception 'Results open 2 hours after the start'; end if;
  if result not in ('won', 'lost') then raise exception 'Result must be won or lost'; end if;
  insert into game_results (game_id, claimed_by, outcome) values (g, auth.uid(), result);
  insert into notifications (user_id, kind, payload)
  values (public.other_member(gm.match_id), 'result_claim', jsonb_build_object('game_id', g, 'outcome', result));
exception when unique_violation then
  raise exception 'A result has already been sent for this game';
end $$;

-- Apply a result. Only callable by other server functions (not granted to users).
create function public.apply_result(g uuid, agree boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  gm games; mt matches; r game_results; pa profiles; pb profiles;
  a_won boolean; ra int; rb int;
begin
  select * into r from game_results where game_id = g for update;
  if r is null or r.state <> 'awaiting' then return; end if;
  select * into gm from games where id = g;
  select * into mt from matches where id = gm.match_id;

  if not agree then
    update game_results set state = 'disputed', resolved_at = now() where game_id = g;
    return;
  end if;

  if gm.friendly then
    update game_results set state = 'confirmed', resolved_at = now(), rating_change_a = 0, rating_change_b = 0
     where game_id = g;
    return;
  end if;

  select * into pa from profiles where id = mt.user_a for update;
  select * into pb from profiles where id = mt.user_b for update;
  -- Did user_a win? The claimer said "won" or "lost" about themselves.
  a_won := (r.claimed_by = mt.user_a) = (r.outcome = 'won');
  ra := public.new_rating(pa.rating, pb.rating, a_won, pa.games_played);
  rb := public.new_rating(pb.rating, pa.rating, not a_won, pb.games_played);

  update profiles set rating = ra, games_played = games_played + 1, level = public.level_for(ra) where id = pa.id;
  update profiles set rating = rb, games_played = games_played + 1, level = public.level_for(rb) where id = pb.id;

  update game_results set state = 'confirmed', resolved_at = now(),
         rating_change_a = ra - pa.rating, rating_change_b = rb - pb.rating
   where game_id = g;

  if public.level_for(ra) > pa.level then
    insert into notifications (user_id, kind, payload) values (pa.id, 'level_up', jsonb_build_object('level', public.level_for(ra)));
  end if;
  if public.level_for(rb) > pb.level then
    insert into notifications (user_id, kind, payload) values (pb.id, 'level_up', jsonb_build_object('level', public.level_for(rb)));
  end if;
end $$;

-- The other player answers: Confirm (true) or Not right (false).
create function public.answer_result(g uuid, agree boolean) returns void
language plpgsql security definer set search_path = public as $$
declare r game_results; gm games;
begin
  select * into r from game_results where game_id = g;
  select * into gm from games where id = g;
  if r is null or gm is null or not public.is_match_member(gm.match_id) then raise exception 'Not your game'; end if;
  if r.claimed_by = auth.uid() then raise exception 'The other player has to confirm'; end if;
  if r.state <> 'awaiting' then raise exception 'This result is already settled'; end if;
  perform public.apply_result(g, agree);
end $$;

-- Runs on a schedule: 24h reminder, 48h auto confirm (the claimed result stands).
create function public.process_results() returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in
    select gr.game_id, gr.claimed_by, g.match_id
      from game_results gr join games g on g.id = gr.game_id
     where gr.state = 'awaiting' and gr.reminded_at is null and gr.claimed_at < now() - interval '24 hours'
  loop
    insert into notifications (user_id, kind, payload)
    select case when m.user_a = r.claimed_by then m.user_b else m.user_a end, 'result_reminder',
           jsonb_build_object('game_id', r.game_id)
      from matches m where m.id = r.match_id;
    update game_results set reminded_at = now() where game_id = r.game_id;
  end loop;

  for r in select game_id from game_results where state = 'awaiting' and claimed_at < now() - interval '48 hours' loop
    perform public.apply_result(r.game_id, true);
  end loop;

  -- "How did it go?" two hours after the start
  insert into notifications (user_id, kind, payload)
  select u, 'result_check', jsonb_build_object('game_id', g.id)
    from games g join matches m on m.id = g.match_id, unnest(array[m.user_a, m.user_b]) u
   where g.status = 'booked' and not g.friendly
     and g.starts_at between now() - interval '3 hours' and now() - interval '2 hours'
     and not exists (select 1 from game_results gr where gr.game_id = g.id)
     and not exists (select 1 from notifications n where n.user_id = u and n.kind = 'result_check'
                       and n.payload->>'game_id' = g.id::text);
end $$;

-- ---- Couples doubles --------------------------------------------------------

create function public.invite_couple(from_m uuid, to_m uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare i uuid;
begin
  if not public.is_match_member(from_m) then raise exception 'Not your pair'; end if;
  if not exists (select 1 from matches where id = from_m and couples_open_a and couples_open_b) then
    raise exception 'You both need to turn on Couples doubles first';
  end if;
  if not exists (select 1 from matches where id = to_m and couples_open_a and couples_open_b and unmatched_at is null) then
    raise exception 'That couple is not open to doubles';
  end if;
  insert into couples_invites (from_match, to_match) values (from_m, to_m) returning id into i;
  return i;
end $$;

create function public.answer_couple_invite(i uuid, accept boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  update couples_invites set status = case when accept then 'accepted' else 'declined' end
   where id = i and status = 'sent' and public.is_match_member(to_match);
  if not found then raise exception 'That invite can no longer be answered'; end if;
end $$;

-- Couples open to doubles in my hub (names, levels and club only).
create function public.open_couples() returns table (match_id uuid, names text[], levels public.padel_level[])
language sql stable security definer set search_path = public as $$
  select m.id, array[a.name, b.name], array[a.level, b.level]
    from matches m join profiles a on a.id = m.user_a join profiles b on b.id = m.user_b,
         profiles me
   where me.id = auth.uid() and m.couples_open_a and m.couples_open_b and m.unmatched_at is null
     and a.hub_id = me.hub_id and b.hub_id = me.hub_id
     and auth.uid() not in (m.user_a, m.user_b)
     and not a.banned and not b.banned
     and not public.is_blocked_between(me.id, a.id) and not public.is_blocked_between(me.id, b.id);
$$;

-- ---- Admin ------------------------------------------------------------------

create function public.admin_ban(target uuid, reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update profiles set banned = true where id = target;
  update matches set unmatched_at = now() where (user_a = target or user_b = target) and unmatched_at is null;
  update reports set status = 'actioned', reviewed_by = auth.uid() where reported = target and status = 'open';
end $$;

-- Lock every function down (Postgres lets anyone run functions by default),
-- then allow only the ones the app is meant to call.
revoke execute on all functions in schema public from public, anon, authenticated;

-- Only the functions meant for the app are callable by signed in users.
grant execute on function
  public.undo_last_swipe(), public.set_my_location(double precision, double precision),
  public.discover(int, int, int, public.padel_level[], boolean), public.match_profile(uuid),
  public.unmatch(uuid), public.set_couples_open(uuid, boolean),
  public.propose_game(uuid, uuid, timestamptz, public.game_mode, boolean, uuid),
  public.accept_game(uuid), public.mark_booked(uuid),
  public.claim_result(uuid, text), public.answer_result(uuid, boolean),
  public.invite_couple(uuid, uuid), public.answer_couple_invite(uuid, boolean), public.open_couples(),
  public.admin_ban(uuid, text)
to authenticated;
-- Helpers used inside row level security policies also need execute.
grant execute on function
  public.is_admin(), public.is_blocked_between(uuid, uuid), public.is_match_member(uuid),
  public.are_matched(uuid, uuid), public.can_view_profile(uuid), public.age_of(date),
  -- pure maths helpers used by triggers
  public.level_for(int), public.start_rating(public.padel_level), public.new_rating(int, int, boolean, int)
to authenticated;
-- apply_result and process_results are deliberately NOT granted: server only.

-- =============================================================================
-- Storage: private photo bucket. Path = <user_id>/<file>
-- =============================================================================
insert into storage.buckets (id, name, public) values ('photos', 'photos', false)
on conflict (id) do nothing;

create policy photos_upload_own on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_read_allowed on storage.objects for select to authenticated
  using (bucket_id = 'photos' and public.can_view_profile(((storage.foldername(name))[1])::uuid));

-- =============================================================================
-- Realtime chat + scheduled jobs (only where the platform provides them)
-- =============================================================================
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.messages, public.games, public.game_results, public.notifications;
  end if;
end $$;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('courted-process-results', '*/10 * * * *', 'select public.process_results()');
  end if;
end $$;

-- Starter clubs (placeholder contact details: replace with each club's real ones)
insert into public.clubs (hub_id, name, area, playtomic_url, website, whatsapp, phone) values
  ('samui', 'Samui Padel Club', 'Bophut', 'https://playtomic.com', null, '66800000001', null),
  ('samui', 'Bophut Padel', 'Bophut', null, null, '66800000002', '66800000002'),
  ('samui', 'Chaweng Courts', 'Chaweng', null, 'https://example.com', '66800000003', null),
  ('samui', 'Lamai Padel House', 'Lamai', 'https://playtomic.com', null, null, '66800000004'),
  ('canggu', 'Canggu Padel Club', 'Canggu', 'https://playtomic.com', null, '62800000001', null),
  ('canggu', 'Berawa Padel', 'Berawa', null, null, '62800000002', null),
  ('canggu', 'Pererenan Courts', 'Pererenan', null, 'https://example.com', null, '62800000003'),
  ('canggu', 'Padel Bali Umalas', 'Umalas', 'https://playtomic.com', null, '62800000004', null);

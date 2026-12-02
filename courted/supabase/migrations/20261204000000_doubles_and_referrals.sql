-- =============================================================================
-- Doubles deck (pairs swiping on pairs), real couples, and invite rewards
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Relationship: couples only play doubles and never appear in the singles deck
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column relationship text not null default 'single' check (relationship in ('single', 'couple')),
  add column referral_code text unique,
  add column boost_until timestamptz,
  add column founding_player boolean not null default false;

grant update (relationship) on public.profiles to authenticated;

-- Short, friendly invite code for everyone (e.g. K7P2QX)
create function public.new_referral_code() returns text
language plpgsql volatile set search_path = public, extensions as $$
declare c text;
begin
  loop
    c := upper(substr(translate(encode(gen_random_bytes(8), 'base64'), '+/=0O1Il', ''), 1, 6));
    exit when length(c) = 6 and not exists (select 1 from profiles where referral_code = c);
  end loop;
  return c;
end $$;

create or replace function public.profiles_set_start_rating() returns trigger
language plpgsql set search_path = public as $$
begin
  new.rating := public.start_rating(new.level);
  new.games_played := 0;
  new.verified := false;
  new.id_verified := false;
  new.selfie_verified_at := null;
  new.id_verified_at := null;
  new.banned := false;
  new.is_admin := false;
  new.boost_until := null;
  new.founding_player := false;
  new.referral_code := public.new_referral_code();
  return new;
end $$;

update public.profiles set referral_code = public.new_referral_code() where referral_code is null;

-- Singles deck: hide couples both ways, boosted people first.
create or replace function public.discover(
  max_miles int default 10, min_age int default 18, max_age int default 99,
  levels public.padel_level[] default null, same_dates boolean default false
) returns table (
  id uuid, name text, age int, gender public.gender, bio text, level public.padel_level,
  distance_mi int, home_clubs text[], availability text[], in_town_until date,
  verified boolean, id_verified boolean, photo_paths text[]
)
language sql stable security definer set search_path = public, extensions as $$
  select p.id, p.name, public.age_of(p.birthdate), p.gender, p.bio, p.level,
         greatest(1, round(st_distance(p.position, me.position) / 1609.34))::int,
         p.home_clubs, p.availability, p.in_town_until, p.verified, p.id_verified,
         array(select ph.path from photos ph where ph.user_id = p.id order by ph.position)
  from profiles me
  join profiles p on p.hub_id = me.hub_id and p.id <> me.id
  where me.id = auth.uid() and not me.banned and me.position is not null and me.relationship = 'single'
    and p.onboarded and not p.banned and p.position is not null and p.relationship = 'single'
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
  order by (coalesce(p.boost_until, 'epoch') > now()) desc, p.id_verified desc, p.verified desc,
           st_distance(p.position, me.position)
  limit 50;
$$;

-- People in a relationship can't swipe on singles either.
-- (Checked by a server helper: users can't read other people's profiles directly.)
create function public.is_single(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select relationship = 'single' from profiles where id = u), false);
$$;

drop policy swipes_own_insert on public.swipes;
create policy swipes_own_insert on public.swipes for insert to authenticated
  with check (
    swiper = auth.uid() and public.can_view_profile(swipee) and swipee <> auth.uid()
    and public.is_single(auth.uid()) and public.is_single(swipee)
  );

-- ---------------------------------------------------------------------------
-- Pairs: two people who play doubles together
--   matched = two singles who matched and both switched on doubles
--   couple  = a real couple who linked their accounts
-- ---------------------------------------------------------------------------
create table public.pairs (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('matched', 'couple')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);

create function public.is_pair_member(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from pairs where id = p and active and auth.uid() in (user_a, user_b));
$$;

-- Both switched on doubles for their match -> they become a pair (and off again -> inactive).
create function public.sync_matched_pair() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.couples_open_a and new.couples_open_b and new.unmatched_at is null then
    insert into pairs (user_a, user_b, kind) values (new.user_a, new.user_b, 'matched')
    on conflict (user_a, user_b) do update set active = true;
  else
    update pairs set active = false where user_a = new.user_a and user_b = new.user_b and kind = 'matched';
  end if;
  return new;
end $$;
create trigger matches_sync_pair after update of couples_open_a, couples_open_b, unmatched_at on public.matches
  for each row execute function public.sync_matched_pair();

-- Real couples link with a one time invite link.
create table public.partner_invites (
  token text primary key default encode(extensions.gen_random_bytes(18), 'hex'),
  inviter uuid not null references public.profiles (id) on delete cascade,
  accepted_by uuid references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create function public.create_partner_invite() returns text
language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if not exists (select 1 from profiles where id = auth.uid() and not banned) then raise exception 'Create your profile first'; end if;
  delete from partner_invites where inviter = auth.uid() and accepted_by is null;
  insert into partner_invites (inviter) values (auth.uid()) returning token into t;
  return t;
end $$;

create function public.accept_partner_invite(t text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv partner_invites; p uuid;
begin
  select * into inv from partner_invites where token = t for update;
  if inv is null or inv.accepted_by is not null then raise exception 'This link is not valid any more'; end if;
  if inv.inviter = auth.uid() then raise exception 'Send this link to your partner'; end if;
  if not exists (select 1 from profiles where id = auth.uid() and not banned) then raise exception 'Create your profile first'; end if;
  update partner_invites set accepted_by = auth.uid() where token = t;
  update profiles set relationship = 'couple' where id in (inv.inviter, auth.uid());
  insert into pairs (user_a, user_b, kind) values (least(inv.inviter, auth.uid()), greatest(inv.inviter, auth.uid()), 'couple')
  on conflict (user_a, user_b) do update set kind = 'couple', active = true
  returning id into p;
  return p;
end $$;

-- ---------------------------------------------------------------------------
-- Pairs swiping on pairs, doubles matches and their group chat
-- ---------------------------------------------------------------------------
create table public.pair_swipes (
  swiper_pair uuid not null references public.pairs (id) on delete cascade,
  swipee_pair uuid not null references public.pairs (id) on delete cascade,
  liked boolean not null,
  by_user uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (swiper_pair, swipee_pair),
  check (swiper_pair <> swipee_pair)
);

create table public.doubles_matches (
  id uuid primary key default gen_random_uuid(),
  pair_a uuid not null references public.pairs (id) on delete cascade,
  pair_b uuid not null references public.pairs (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (pair_a < pair_b),
  unique (pair_a, pair_b)
);

create table public.doubles_messages (
  id uuid primary key default gen_random_uuid(),
  doubles_match_id uuid not null references public.doubles_matches (id) on delete cascade,
  sender_id uuid references public.profiles (id) on delete set null,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index doubles_messages_idx on public.doubles_messages (doubles_match_id, created_at);

create function public.is_active_pair(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from pairs where id = p and active);
$$;

create function public.is_doubles_member(dm uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from doubles_matches d join pairs p on p.id in (d.pair_a, d.pair_b)
     where d.id = dm and p.active and auth.uid() in (p.user_a, p.user_b)
  );
$$;

create function public.on_pair_swipe() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.liked and exists (select 1 from pair_swipes where swiper_pair = new.swipee_pair and swipee_pair = new.swiper_pair and liked) then
    insert into doubles_matches (pair_a, pair_b)
    values (least(new.swiper_pair, new.swipee_pair), greatest(new.swiper_pair, new.swipee_pair))
    on conflict do nothing;
  end if;
  return new;
end $$;
create trigger pair_swipes_match after insert on public.pair_swipes for each row execute function public.on_pair_swipe();

-- Doubles deck: other active pairs on my island (names, ages, levels, rough distance, photos).
create function public.discover_pairs(my_pair uuid, max_miles int default 10) returns table (
  pair_id uuid, kind text, names text[], ages int[], levels public.padel_level[], distance_mi int,
  verified boolean, photo_paths text[]
)
language sql stable security definer set search_path = public, extensions as $$
  select o.id, o.kind, array[a.name, b.name], array[public.age_of(a.birthdate), public.age_of(b.birthdate)],
         array[a.level, b.level],
         greatest(1, round(least(st_distance(a.position, me.position), st_distance(b.position, me.position)) / 1609.34))::int,
         a.verified and b.verified,
         array(select ph.path from photos ph where ph.user_id in (a.id, b.id) and ph.position = 0)
  from profiles me
  join pairs mine on mine.id = my_pair and mine.active and me.id in (mine.user_a, mine.user_b)
  join pairs o on o.active and o.id <> mine.id
  join profiles a on a.id = o.user_a
  join profiles b on b.id = o.user_b
  where me.id = auth.uid() and not me.banned and me.position is not null
    and a.hub_id = me.hub_id and b.hub_id = me.hub_id and not a.banned and not b.banned
    and a.position is not null and b.position is not null
    and auth.uid() not in (o.user_a, o.user_b)
    and st_dwithin(a.position, me.position, least(greatest(max_miles, 1), 50) * 1609.34)
    and not exists (select 1 from pair_swipes s where s.swiper_pair = mine.id and s.swipee_pair = o.id)
    and not public.is_blocked_between(me.id, a.id) and not public.is_blocked_between(me.id, b.id)
  order by 6
  limit 50;
$$;

-- ---------------------------------------------------------------------------
-- Invite rewards. A friend counts once they finish their profile AND pass the
-- selfie check, so fake accounts can't farm rewards. Rewards are given here,
-- on the server, never by the phone.
-- ---------------------------------------------------------------------------
create table public.referrals (
  referee uuid primary key references public.profiles (id) on delete cascade, -- each person can be referred once
  referrer uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'qualified')),
  created_at timestamptz not null default now(),
  qualified_at timestamptz,
  check (referee <> referrer)
);
create index referrals_referrer_idx on public.referrals (referrer);

-- New person enters a friend's code (within 7 days of signing up).
create function public.claim_referral(code text) returns void
language plpgsql security definer set search_path = public as $$
declare me profiles; ref uuid;
begin
  select * into me from profiles where id = auth.uid();
  if me is null then raise exception 'Create your profile first'; end if;
  if me.created_at < now() - interval '7 days' then raise exception 'Invite codes can only be used in your first week'; end if;
  select id into ref from profiles where referral_code = upper(trim(code)) and not banned;
  if ref is null then raise exception 'That invite code is not valid'; end if;
  if ref = me.id then raise exception 'You cannot use your own code'; end if;
  insert into referrals (referee, referrer) values (me.id, ref);
  perform public.qualify_referral(me.id);
exception when unique_violation then
  raise exception 'You have already used an invite code';
end $$;

-- Server only: check if a referral now counts, and hand out rewards.
create function public.qualify_referral(referee_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r referrals; total int;
begin
  select * into r from referrals where referee = referee_id and status = 'pending' for update;
  if r is null then return; end if;
  if not exists (select 1 from profiles where id = referee_id and onboarded and verified and not banned) then return; end if;

  update referrals set status = 'qualified', qualified_at = now() where referee = referee_id;
  -- 24 hour Boost for both people (stacks)
  update profiles set boost_until = greatest(coalesce(boost_until, now()), now()) + interval '24 hours'
   where id in (r.referrer, r.referee);
  select count(*) into total from referrals where referrer = r.referrer and status = 'qualified';
  if total >= 3 then update profiles set founding_player = true where id = r.referrer; end if;
  insert into notifications (user_id, kind, payload)
  values (r.referrer, 'referral_qualified', jsonb_build_object('total', total));
end $$;

-- When someone finishes onboarding or passes the selfie check, see if their referral now counts.
create function public.on_profile_maybe_qualify() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.onboarded and new.verified) and not (old.onboarded and old.verified) then
    perform public.qualify_referral(new.id);
  end if;
  return new;
end $$;
create trigger profiles_qualify_referral after update of onboarded, verified on public.profiles
  for each row execute function public.on_profile_maybe_qualify();

create function public.my_referral_stats() returns table (
  code text, qualified int, pending int, boost_until timestamptz, founding_player boolean
)
language sql stable security definer set search_path = public as $$
  select p.referral_code,
         (select count(*)::int from referrals where referrer = p.id and status = 'qualified'),
         (select count(*)::int from referrals where referrer = p.id and status = 'pending'),
         p.boost_until, p.founding_player
  from profiles p where p.id = auth.uid();
$$;

-- ---------------------------------------------------------------------------
-- Row level security and grants
-- ---------------------------------------------------------------------------
alter table public.pairs enable row level security;
alter table public.partner_invites enable row level security;
alter table public.pair_swipes enable row level security;
alter table public.doubles_matches enable row level security;
alter table public.doubles_messages enable row level security;
alter table public.referrals enable row level security;

revoke all on public.pairs, public.partner_invites, public.pair_swipes, public.doubles_matches,
  public.doubles_messages, public.referrals from anon, authenticated;

grant select on public.pairs to authenticated;
create policy pairs_member_read on public.pairs for select to authenticated using (auth.uid() in (user_a, user_b));

grant select, insert on public.pair_swipes to authenticated;
create policy pair_swipes_read on public.pair_swipes for select to authenticated using (public.is_pair_member(swiper_pair));
create policy pair_swipes_insert on public.pair_swipes for insert to authenticated
  with check (by_user = auth.uid() and public.is_pair_member(swiper_pair)
              and public.is_active_pair(swipee_pair));

grant select on public.doubles_matches to authenticated;
create policy doubles_matches_read on public.doubles_matches for select to authenticated using (public.is_doubles_member(id));

grant select, insert on public.doubles_messages to authenticated;
create policy doubles_messages_read on public.doubles_messages for select to authenticated using (public.is_doubles_member(doubles_match_id));
create policy doubles_messages_send on public.doubles_messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_doubles_member(doubles_match_id));

grant select on public.referrals to authenticated;
create policy referrals_own_read on public.referrals for select to authenticated using (referrer = auth.uid() or referee = auth.uid());
-- partner_invites: no direct access, only through the functions above.

revoke execute on function public.new_referral_code(), public.qualify_referral(uuid) from public, anon, authenticated;
-- Used by the sign up trigger (only returns a random code).
grant execute on function public.new_referral_code() to authenticated;
revoke execute on function public.is_active_pair(uuid), public.is_single(uuid), public.is_pair_member(uuid), public.is_doubles_member(uuid), public.create_partner_invite(),
  public.accept_partner_invite(text), public.discover_pairs(uuid, int), public.claim_referral(text),
  public.my_referral_stats() from public, anon;
grant execute on function public.is_active_pair(uuid), public.is_single(uuid), public.is_pair_member(uuid), public.is_doubles_member(uuid), public.create_partner_invite(),
  public.accept_partner_invite(text), public.discover_pairs(uuid, int), public.claim_referral(text),
  public.my_referral_stats() to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.doubles_messages;
  end if;
end $$;

-- =============================================================================
-- Selfie and ID verification (provider: Persona)
--
-- * Selfie check  -> profiles.verified    (blue tick)
-- * ID check      -> profiles.id_verified (gold badge, also counts as selfie verified)
-- * Only the server can set these: the verification webhook (Edge Function,
--   service role) calls apply_verification() after checking Persona's signature.
-- * We never store ID images or document data, only the outcome and dates.
-- =============================================================================

alter table public.profiles
  add column id_verified boolean not null default false,
  add column selfie_verified_at timestamptz,
  add column id_verified_at timestamptz;

-- New profiles can never start verified, whatever the phone sends.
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
  return new;
end $$;

create table public.verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('selfie', 'id')),
  provider text not null default 'persona',
  provider_ref text not null unique, -- Persona inquiry id (inq_...)
  status text not null default 'created'
    check (status in ('created', 'pending', 'needs_review', 'approved', 'declined', 'expired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index verifications_user_idx on public.verifications (user_id, created_at desc);

alter table public.verifications enable row level security;
revoke all on public.verifications from anon, authenticated;
grant select on public.verifications to authenticated;
create policy verifications_own_read on public.verifications for select to authenticated using (user_id = auth.uid());
-- No insert/update for users: only the Edge Functions (service role) write here.

-- Called by the webhook after the signature is verified. Server only.
create function public.apply_verification(ref text, new_status text) returns void
language plpgsql security definer set search_path = public as $$
declare v verifications;
begin
  if new_status not in ('pending', 'needs_review', 'approved', 'declined', 'expired') then
    raise exception 'Unknown status %', new_status;
  end if;
  select * into v from verifications where provider_ref = ref for update;
  if v is null then raise exception 'Unknown verification %', ref; end if;
  -- An approved check stays approved (late or replayed events can't undo it).
  if v.status = 'approved' then return; end if;

  update verifications set status = new_status, updated_at = now() where id = v.id;

  if new_status = 'approved' then
    if v.kind = 'id' then
      update profiles
         set id_verified = true, id_verified_at = now(),
             verified = true, selfie_verified_at = coalesce(selfie_verified_at, now())
       where id = v.user_id;
    else
      update profiles set verified = true, selfie_verified_at = now() where id = v.user_id;
    end if;
    insert into notifications (user_id, kind, payload)
    values (v.user_id, 'verified', jsonb_build_object('kind', v.kind));
  end if;
end $$;

revoke execute on function public.apply_verification(text, text) from public, anon, authenticated;
grant execute on function public.apply_verification(text, text) to service_role;

-- How many checks has this user started today? (limits abuse and cost)
create function public.verification_attempts_today(uid uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from verifications where user_id = uid and created_at > now() - interval '24 hours';
$$;
revoke execute on function public.verification_attempts_today(uuid) from public, anon, authenticated;
grant execute on function public.verification_attempts_today(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- Show badges, and put verified people first in the deck.
-- (Return types change, so the functions are recreated.)
-- ---------------------------------------------------------------------------
drop function public.discover(int, int, int, public.padel_level[], boolean);
create function public.discover(
  max_miles int default 10,
  min_age int default 18,
  max_age int default 99,
  levels public.padel_level[] default null,
  same_dates boolean default false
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
  order by p.id_verified desc, p.verified desc, st_distance(p.position, me.position)
  limit 50;
$$;

drop function public.match_profile(uuid);
create function public.match_profile(m uuid) returns table (
  id uuid, name text, age int, bio text, level public.padel_level, home_clubs text[],
  in_town_until date, verified boolean, id_verified boolean, instagram text, photo_paths text[]
)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, public.age_of(p.birthdate), p.bio, p.level, p.home_clubs,
         p.in_town_until, p.verified, p.id_verified, p.instagram,
         array(select ph.path from photos ph where ph.user_id = p.id order by ph.position)
  from matches mt
  join profiles p on p.id = case when mt.user_a = auth.uid() then mt.user_b else mt.user_a end
  where mt.id = m and mt.unmatched_at is null and auth.uid() in (mt.user_a, mt.user_b)
    and not p.banned;
$$;

revoke execute on function public.discover(int, int, int, public.padel_level[], boolean) from public, anon;
revoke execute on function public.match_profile(uuid) from public, anon;
grant execute on function public.discover(int, int, int, public.padel_level[], boolean) to authenticated;
grant execute on function public.match_profile(uuid) to authenticated;

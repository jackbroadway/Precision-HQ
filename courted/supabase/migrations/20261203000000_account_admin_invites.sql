-- =============================================================================
-- Account deletion, admin tools and "bring a mate" invites for doubles
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Account deletion: deleting the auth user (done by the delete-account Edge
-- Function) removes the profile and, through cascades, everything else.
-- These references would otherwise block a delete, so they let go instead.
-- ---------------------------------------------------------------------------
alter table public.reports drop constraint reports_reviewed_by_fkey,
  add constraint reports_reviewed_by_fkey foreign key (reviewed_by) references public.profiles (id) on delete set null;
alter table public.games drop constraint games_booked_by_fkey,
  add constraint games_booked_by_fkey foreign key (booked_by) references public.profiles (id) on delete set null;

-- ---------------------------------------------------------------------------
-- Admin: review reports
-- ---------------------------------------------------------------------------
create function public.admin_reports(only_open boolean default true) returns table (
  id uuid, reason text, details text, status text, created_at timestamptz,
  reporter_name text, reported_id uuid, reported_name text, reported_banned boolean, reports_against int
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return query
    select r.id, r.reason, r.details, r.status, r.created_at,
           rp.name, r.reported, rd.name, rd.banned,
           (select count(*)::int from reports x where x.reported = r.reported)
      from reports r
      left join profiles rp on rp.id = r.reporter
      left join profiles rd on rd.id = r.reported
     where not only_open or r.status = 'open'
     order by r.created_at desc
     limit 200;
end $$;

create function public.admin_dismiss_report(report uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update reports set status = 'dismissed', reviewed_by = auth.uid() where id = report and status = 'open';
end $$;

create function public.admin_unban(target uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update profiles set banned = false where id = target;
end $$;

-- ---------------------------------------------------------------------------
-- Bring a mate: each player in a Double Date Doubles game invites one friend.
-- The link holds a long random token; whoever has it can see the game's club,
-- time and the inviter's first name, and nothing else.
-- ---------------------------------------------------------------------------
create table public.game_guests (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games (id) on delete cascade,
  invited_by uuid not null references public.profiles (id) on delete cascade,
  token text not null unique default encode(extensions.gen_random_bytes(18), 'hex'),
  guest_id uuid references public.profiles (id) on delete set null,
  guest_name text,
  status text not null default 'invited' check (status in ('invited', 'joined')),
  created_at timestamptz not null default now(),
  unique (game_id, invited_by)
);

alter table public.game_guests enable row level security;
revoke all on public.game_guests from anon, authenticated;
grant select on public.game_guests to authenticated;
create policy game_guests_read on public.game_guests for select to authenticated
  using (
    guest_id = auth.uid()
    or exists (select 1 from games g where g.id = game_id and public.is_match_member(g.match_id))
  );

-- The inviter's link (one per player per game; asking again returns the same link).
create function public.create_game_invite(g uuid) returns text
language plpgsql security definer set search_path = public as $$
declare gm games; t text;
begin
  select * into gm from games where id = g;
  if gm is null or not public.is_match_member(gm.match_id) then raise exception 'Not your game'; end if;
  if gm.mode <> 'doubles' then raise exception 'Only Double Date Doubles games have mates'; end if;
  if gm.status not in ('accepted', 'booked') then raise exception 'Invite your mate once the game is accepted'; end if;
  insert into game_guests (game_id, invited_by) values (g, auth.uid())
  on conflict (game_id, invited_by) do nothing;
  select token into t from game_guests where game_id = g and invited_by = auth.uid();
  return t;
end $$;

-- What the invited friend sees before joining.
create function public.game_invite_info(t text) returns table (
  club text, area text, starts_at timestamptz, inviter_name text, status text, already_joined boolean
)
language sql stable security definer set search_path = public as $$
  select c.name, c.area, g.starts_at, p.name, gg.status, gg.guest_id is not null
    from game_guests gg
    join games g on g.id = gg.game_id
    join clubs c on c.id = g.club_id
    join profiles p on p.id = gg.invited_by
   where gg.token = t and g.status in ('accepted', 'booked') and not p.banned;
$$;

create function public.join_game_invite(t text) returns void
language plpgsql security definer set search_path = public as $$
declare gg game_guests; gm games; me profiles;
begin
  select * into gg from game_guests where token = t for update;
  if gg is null then raise exception 'This invite link is not valid'; end if;
  select * into gm from games where id = gg.game_id;
  select * into me from profiles where id = auth.uid();
  if me is null then raise exception 'Create your profile first'; end if;
  if me.banned then raise exception 'This account cannot join games'; end if;
  if gm.status not in ('accepted', 'booked') then raise exception 'This game is no longer on'; end if;
  if exists (select 1 from matches m where m.id = gm.match_id and auth.uid() in (m.user_a, m.user_b)) then
    raise exception 'You are already playing in this game';
  end if;
  if public.is_blocked_between(auth.uid(), gg.invited_by) then raise exception 'This invite link is not valid'; end if;
  if gg.guest_id is not null and gg.guest_id <> auth.uid() then raise exception 'Someone has already joined with this link'; end if;
  update game_guests set guest_id = auth.uid(), guest_name = me.name, status = 'joined' where id = gg.id;
  insert into notifications (user_id, kind, payload)
  values (gg.invited_by, 'mate_joined', jsonb_build_object('game_id', gg.game_id, 'name', me.name));
end $$;

revoke execute on function public.admin_reports(boolean), public.admin_dismiss_report(uuid), public.admin_unban(uuid),
  public.create_game_invite(uuid), public.game_invite_info(text), public.join_game_invite(text)
  from public, anon;
grant execute on function public.admin_reports(boolean), public.admin_dismiss_report(uuid), public.admin_unban(uuid),
  public.create_game_invite(uuid), public.game_invite_info(text), public.join_game_invite(text)
  to authenticated;

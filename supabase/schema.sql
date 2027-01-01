-- Precision HQ trading journal — run this once in the Supabase SQL editor
-- (Project → SQL Editor → New query → paste all of this → Run).
--
-- After running it, one manual dashboard step is still required: go to
-- Authentication → Hooks, and set "Before User Created" to the
-- public.check_allowed_email function created below. That's what actually
-- turns the allowlist on — without it, the table exists but isn't enforced.

-- ---------------------------------------------------------------------
-- 1. Allowlist of emails who are permitted to sign up at all.
-- ---------------------------------------------------------------------
create table if not exists public.allowed_emails (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table public.allowed_emails enable row level security;
-- Intentionally no policies: nobody (not even signed-in members) can read
-- or write this table from the client. Only you, adding rows yourself via
-- the Supabase dashboard's Table Editor, and the SECURITY DEFINER function
-- below, can touch it.

-- Add approved emails here, or later from the Table Editor UI:
-- insert into public.allowed_emails (email) values ('someone@example.com');

-- ---------------------------------------------------------------------
-- 2. Trades
-- ---------------------------------------------------------------------
create table if not exists public.trades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  pair text not null,
  direction text not null check (direction in ('Long', 'Short')),
  session text not null check (
    session in ('London', 'New York', 'Asian', 'London/NY Overlap')
  ),
  risk_percent numeric not null,
  result_r numeric not null,
  setup_tag text,
  emotion text,
  followed_plan boolean not null,
  notes text,
  screenshot_path text,
  created_at timestamptz not null default now()
);

alter table public.trades enable row level security;

create policy "Members can view their own trades" on public.trades
  for select using (auth.uid() = user_id);

create policy "Members can insert their own trades" on public.trades
  for insert with check (auth.uid() = user_id);

create policy "Members can update their own trades" on public.trades
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Members can delete their own trades" on public.trades
  for delete using (auth.uid() = user_id);

create index if not exists trades_user_id_created_at_idx
  on public.trades (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- 3. Weekly reviews (one reflection per member per week)
-- ---------------------------------------------------------------------
create table if not exists public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  week_start date not null,
  reflection text,
  updated_at timestamptz not null default now(),
  unique (user_id, week_start)
);

alter table public.weekly_reviews enable row level security;

create policy "Members can view their own weekly reviews" on public.weekly_reviews
  for select using (auth.uid() = user_id);

create policy "Members can insert their own weekly reviews" on public.weekly_reviews
  for insert with check (auth.uid() = user_id);

create policy "Members can update their own weekly reviews" on public.weekly_reviews
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- 4. Storage bucket for trade screenshots (private — signed URLs only)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('trade-screenshots', 'trade-screenshots', false)
on conflict (id) do nothing;

create policy "Members can view their own screenshots" on storage.objects
  for select using (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Members can upload their own screenshots" on storage.objects
  for insert with check (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Members can update their own screenshots" on storage.objects
  for update using (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Members can delete their own screenshots" on storage.objects
  for delete using (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------
-- 5. Signup allowlist enforcement
--
-- Wired up as the "Before User Created" Auth Hook (Authentication → Hooks
-- in the dashboard, a manual one-time dashboard step — Supabase doesn't
-- let SQL turn a hook on by itself). Supabase Auth calls this for every
-- signup attempt, before the account is created, and blocks it if this
-- returns an error.
-- ---------------------------------------------------------------------
create or replace function public.check_allowed_email(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  incoming_email text := lower(event -> 'user' ->> 'email');
begin
  if incoming_email is null or not exists (
    select 1 from public.allowed_emails where email = incoming_email
  ) then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 403,
        'message', 'This email isn''t on the approved list for Precision HQ Journal.'
      )
    );
  end if;

  return jsonb_build_object();
end;
$$;

revoke execute on function public.check_allowed_email from public, anon, authenticated;
grant execute on function public.check_allowed_email to supabase_auth_admin;

-- ---------------------------------------------------------------------
-- 6. Entitlements (NEW — run just this section, everything above this
-- already ran). Tracks who has indicator / VIP access. Matched by email,
-- not user_id, because a purchase can happen before someone ever signs
-- up for the members dashboard. Indicator rows are inserted automatically
-- by netlify/functions/stripe-webhook.js; VIP rows (no Stripe product for
-- VIP yet) are added manually here, e.g.:
--   insert into public.entitlements (email, product, source)
--   values ('member@example.com', 'vip', 'manual');
-- ---------------------------------------------------------------------
create table if not exists public.entitlements (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  product text not null check (product in ('indicator', 'vip')),
  source text not null default 'manual' check (source in ('manual', 'stripe')),
  granted_at timestamptz not null default now(),
  unique (email, product)
);

alter table public.entitlements enable row level security;

create policy "Members can view their own entitlements" on public.entitlements
  for select using (lower(email) = lower(auth.jwt() ->> 'email'));
-- No insert/update/delete policy — only the service role (the Stripe
-- webhook function, or you via the Table Editor) can write to this table.

-- ---------------------------------------------------------------------
-- 7. Open signup to everyone (NEW — run just this section).
--
-- The login now gates the whole members area (mentorship application,
-- VIP, indicator, course, journal) via /dashboard, not just the trading
-- journal — so it needs to let any new visitor create a free account,
-- not just emails you've pre-approved. This replaces the allowlist
-- check with a no-op: the "Before User Created" hook in Authentication →
-- Hooks stays pointed at this same function, so there's no dashboard
-- step to redo — only what the function does changes.
--
-- The Trading Journal specifically stays restricted: it's no longer
-- gated by who can sign up, but by a 'journal' entitlement, same as
-- indicator/VIP. Grant it the same way:
--   insert into public.entitlements (email, product, source)
--   values ('member@example.com', 'journal', 'manual');
-- ---------------------------------------------------------------------
alter table public.entitlements drop constraint if exists entitlements_product_check;
alter table public.entitlements add constraint entitlements_product_check
  check (product in ('indicator', 'vip', 'journal'));

create or replace function public.check_allowed_email(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  return jsonb_build_object();
end;
$$;

-- ---------------------------------------------------------------------
-- 8. Enforce the 'journal' entitlement at the database level (NEW — run
-- just this section).
--
-- Sections 6/7 only taught the app's UI to hide the journal from anyone
-- without a 'journal' entitlement. That's not real enforcement: the
-- trades/weekly_reviews policies from sections 2/3 only ever checked
-- "is this your own row", not "do you actually have journal access" —
-- so once signup is open to everyone, any signed-in account could call
-- the Supabase API directly and use the journal for free, bypassing the
-- UI gate entirely. This replaces those policies so the database itself
-- requires a 'journal' entitlement, not just matching user_id.
-- ---------------------------------------------------------------------
drop policy if exists "Members can view their own trades" on public.trades;
create policy "Members can view their own trades" on public.trades
  for select using (
    auth.uid() = user_id
    and exists (
      select 1 from public.entitlements
      where product = 'journal' and lower(email) = lower(auth.jwt() ->> 'email')
    )
  );

drop policy if exists "Members can insert their own trades" on public.trades;
create policy "Members can insert their own trades" on public.trades
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.entitlements
      where product = 'journal' and lower(email) = lower(auth.jwt() ->> 'email')
    )
  );

drop policy if exists "Members can update their own trades" on public.trades;
create policy "Members can update their own trades" on public.trades
  for update using (
    auth.uid() = user_id
    and exists (
      select 1 from public.entitlements
      where product = 'journal' and lower(email) = lower(auth.jwt() ->> 'email')
    )
  ) with check (auth.uid() = user_id);

drop policy if exists "Members can delete their own trades" on public.trades;
create policy "Members can delete their own trades" on public.trades
  for delete using (
    auth.uid() = user_id
    and exists (
      select 1 from public.entitlements
      where product = 'journal' and lower(email) = lower(auth.jwt() ->> 'email')
    )
  );

drop policy if exists "Members can view their own weekly reviews" on public.weekly_reviews;
create policy "Members can view their own weekly reviews" on public.weekly_reviews
  for select using (
    auth.uid() = user_id
    and exists (
      select 1 from public.entitlements
      where product = 'journal' and lower(email) = lower(auth.jwt() ->> 'email')
    )
  );

drop policy if exists "Members can insert their own weekly reviews" on public.weekly_reviews;
create policy "Members can insert their own weekly reviews" on public.weekly_reviews
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.entitlements
      where product = 'journal' and lower(email) = lower(auth.jwt() ->> 'email')
    )
  );

drop policy if exists "Members can update their own weekly reviews" on public.weekly_reviews;
create policy "Members can update their own weekly reviews" on public.weekly_reviews
  for update using (
    auth.uid() = user_id
    and exists (
      select 1 from public.entitlements
      where product = 'journal' and lower(email) = lower(auth.jwt() ->> 'email')
    )
  ) with check (auth.uid() = user_id);

drop policy if exists "Members can view their own screenshots" on storage.objects;
create policy "Members can view their own screenshots" on storage.objects
  for select using (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1 from public.entitlements
      where product = 'journal' and lower(email) = lower(auth.jwt() ->> 'email')
    )
  );

drop policy if exists "Members can upload their own screenshots" on storage.objects;
create policy "Members can upload their own screenshots" on storage.objects
  for insert with check (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1 from public.entitlements
      where product = 'journal' and lower(email) = lower(auth.jwt() ->> 'email')
    )
  );

drop policy if exists "Members can update their own screenshots" on storage.objects;
create policy "Members can update their own screenshots" on storage.objects
  for update using (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1 from public.entitlements
      where product = 'journal' and lower(email) = lower(auth.jwt() ->> 'email')
    )
  );

drop policy if exists "Members can delete their own screenshots" on storage.objects;
create policy "Members can delete their own screenshots" on storage.objects
  for delete using (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1 from public.entitlements
      where product = 'journal' and lower(email) = lower(auth.jwt() ->> 'email')
    )
  );

-- ---------------------------------------------------------------------
-- 9. Grant base table privileges (NEW — run just this section).
--
-- RLS policies only restrict *which rows* a role can see once it's
-- already allowed to touch the table at all — they don't substitute for
-- the underlying grant. These tables never got the standard Supabase
-- default privileges, so every request came back 403 regardless of the
-- policies above being correct. Each grant below matches exactly what
-- that table's policies actually allow, nothing broader.
-- ---------------------------------------------------------------------
grant select on public.entitlements to authenticated;
grant select, insert, update, delete on public.entitlements to service_role;

grant select, insert, update, delete on public.trades to authenticated;
grant select, insert, update, delete on public.trades to service_role;

grant select, insert, update on public.weekly_reviews to authenticated;
grant select, insert, update, delete on public.weekly_reviews to service_role;

-- ---------------------------------------------------------------------
-- 10. Let risk and result be logged in percent/R or in currency (NEW —
-- run just this section).
--
-- risk_percent/result_r only ever stored a percent-of-account and an
-- R-multiple. Renamed to risk_value/result_value (same numbers, just a
-- name that doesn't lie about the unit), plus a unit column per trade
-- so the app knows how to label and format whatever was actually typed.
-- Existing rows default to the units they were always logged in.
-- ---------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'trades' and column_name = 'risk_percent'
  ) then
    alter table public.trades rename column risk_percent to risk_value;
  end if;
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'trades' and column_name = 'result_r'
  ) then
    alter table public.trades rename column result_r to result_value;
  end if;
end $$;

alter table public.trades add column if not exists risk_unit text
  not null default 'percent' check (risk_unit in ('percent', 'currency'));
alter table public.trades add column if not exists result_unit text
  not null default 'r' check (result_unit in ('r', 'currency'));

-- ---------------------------------------------------------------------
-- 11. Split the single "currency" unit into usd/gbp (NEW — run just
-- this section, after section 10).
--
-- Jack trades in GBP, so £ is the primary currency option now, with $
-- kept as a second choice. Any row already logged as the generic
-- 'currency' (from before this existed) defaults to 'usd' — the only
-- currency that existed until now — since there's no way to recover
-- which one was actually meant.
-- Constraints are relaxed first to allow both the old and new values,
-- then the rows are updated, then the constraints are tightened to drop
-- 'currency' for good - doing the update before relaxing the constraint
-- fails on any database that actually has 'currency' rows, since the old
-- check doesn't allow writing 'usd' yet.
-- ---------------------------------------------------------------------
alter table public.trades drop constraint if exists trades_risk_unit_check;
alter table public.trades add constraint trades_risk_unit_check
  check (risk_unit in ('percent', 'usd', 'gbp', 'currency'));

alter table public.trades drop constraint if exists trades_result_unit_check;
alter table public.trades add constraint trades_result_unit_check
  check (result_unit in ('r', 'usd', 'gbp', 'currency'));

update public.trades set risk_unit = 'usd' where risk_unit = 'currency';
update public.trades set result_unit = 'usd' where result_unit = 'currency';

alter table public.trades drop constraint if exists trades_risk_unit_check;
alter table public.trades add constraint trades_risk_unit_check
  check (risk_unit in ('percent', 'usd', 'gbp'));

alter table public.trades drop constraint if exists trades_result_unit_check;
alter table public.trades add constraint trades_result_unit_check
  check (result_unit in ('r', 'usd', 'gbp'));

-- ---------------------------------------------------------------------
-- 12. Profiles (just a display name for now, one row per signed-up
-- member) - run this section on its own.
--
-- Signup only ever collects an email (for the one-time code), so there
-- was nowhere to put a name for the dashboard's "Hey, <name>" greeting.
-- This is deliberately separate from entitlements/trades since every
-- signed-up member gets a profile row, not just journal/VIP/indicator
-- members.
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  full_name text,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Members can view their own profile" on public.profiles
  for select using (auth.uid() = user_id);

create policy "Members can insert their own profile" on public.profiles
  for insert with check (auth.uid() = user_id);

create policy "Members can update their own profile" on public.profiles
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.profiles to service_role;

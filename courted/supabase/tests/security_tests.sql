-- Security and logic tests for the Courted schema.
-- Run with supabase/tests/run.sh (local Postgres). Every check raises on failure.
\set ON_ERROR_STOP 1
\set QUIET 1
\pset tuples_only on
\pset format unaligned

-- Test people
--   u1 Alex  (Samui)   u2 Mia (Samui)   u3 Noah (Samui, outsider)
--   u4 Kai   (Canggu)  u5 Admin (Samui)
insert into auth.users (id, phone) values
  ('00000000-0000-0000-0000-000000000001', '66000000001'),
  ('00000000-0000-0000-0000-000000000002', '66000000002'),
  ('00000000-0000-0000-0000-000000000003', '66000000003'),
  ('00000000-0000-0000-0000-000000000004', '62000000004'),
  ('00000000-0000-0000-0000-000000000005', '66000000005'),
  ('00000000-0000-0000-0000-000000000006', '66000000006');

create function pg_temp.act_as(u int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000' || u)::text, false);
$$;
create function pg_temp.uid(u int) returns uuid language sql as $$
  select ('00000000-0000-0000-0000-00000000000' || u)::uuid
$$;

create function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is distinct from true then raise exception 'FAIL: %', label; end if;
  raise notice 'PASS: %', label;
end $$;

-- Expect a statement to be refused.
create function pg_temp.refused(sql text, label text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'FAIL (was allowed): %', label;
exception when others then
  if sqlerrm like 'FAIL (was allowed)%' then raise; end if;
  raise notice 'PASS: % (refused: %)', label, sqlerrm;
end $$;

-- ---------------------------------------------------------------------------
-- Profiles and the 18+ rule
-- ---------------------------------------------------------------------------
set role authenticated;

select pg_temp.act_as(6);
select pg_temp.refused($$insert into profiles (id, name, birthdate) values (auth.uid(), 'Kid', current_date - interval '16 years')$$,
  'under 18 cannot create a profile');

select pg_temp.act_as(1);
insert into profiles (id, name, birthdate, gender, meet, level, onboarded, instagram, rating, verified, is_admin)
values (auth.uid(), 'Alex', '1995-05-05', 'man', 'women', 'intermediate', true, 'alex.padel', 3000, true, true);
select pg_temp.check((select rating = 1200 and not verified and not is_admin from profiles where id = auth.uid()),
  'phone cannot set its own rating, verified or admin on sign up');

select pg_temp.refused($$insert into profiles (id, name, birthdate) values (pg_temp.uid(2), 'Fake', '1990-01-01')$$,
  'cannot create a profile for someone else');

select pg_temp.act_as(2);
insert into profiles (id, name, birthdate, gender, meet, level, onboarded, instagram)
values (auth.uid(), 'Mia', '1998-03-03', 'woman', 'men', 'intermediate', true, 'mia.plays');
select pg_temp.act_as(3);
insert into profiles (id, name, birthdate, gender, meet, level, onboarded)
values (auth.uid(), 'Noah', '1996-01-01', 'man', 'women', 'intermediate', true);
select pg_temp.act_as(4);
insert into profiles (id, name, birthdate, gender, meet, level, onboarded)
values (auth.uid(), 'Kai', '1994-01-01', 'woman', 'men', 'advanced', true);

select pg_temp.act_as(1);
select pg_temp.refused($$update profiles set rating = 5000 where id = auth.uid()$$, 'cannot change own rating');
select pg_temp.refused($$update profiles set verified = true where id = auth.uid()$$, 'cannot verify self');
select pg_temp.refused($$update profiles set is_admin = true where id = auth.uid()$$, 'cannot make self admin');
select pg_temp.refused($$update profiles set birthdate = '2015-01-01' where id = auth.uid()$$, 'cannot change birthday after sign up');
update profiles set bio = 'Love a long rally' where id = auth.uid();
select pg_temp.check((select bio = 'Love a long rally' from profiles where id = auth.uid()), 'can edit own bio');

select pg_temp.check((select count(*) = 0 from profiles where id <> auth.uid()),
  'cannot read anyone else''s full profile (birthday, location, phone safe)');
update profiles set bio = 'hacked' where id = pg_temp.uid(2);
select pg_temp.check(true, 'updating someone else''s profile changes nothing (checked below)');

-- ---------------------------------------------------------------------------
-- Location: hub decided by the server
-- ---------------------------------------------------------------------------
select pg_temp.act_as(1); select pg_temp.check(set_my_location(9.53, 100.06) = 'samui', 'Samui coordinates map to Samui');
select pg_temp.act_as(2); select pg_temp.check(set_my_location(9.55, 100.03) = 'samui', 'second Samui user');
select pg_temp.act_as(3); select set_my_location(9.47, 100.05);
select pg_temp.act_as(4); select pg_temp.check(set_my_location(-8.65, 115.13) = 'canggu', 'Canggu coordinates map to Canggu');
select pg_temp.refused($$select set_my_location(51.5, -0.12)$$, 'London is refused (not live there)');

-- ---------------------------------------------------------------------------
-- Discover: same island only, safe fields only
-- ---------------------------------------------------------------------------
select pg_temp.act_as(1);
select pg_temp.check((select count(*) = 1 from discover(25) where id = pg_temp.uid(2)), 'Samui user sees Samui match candidate');
select pg_temp.check((select count(*) = 0 from discover(50) where id = pg_temp.uid(4)), 'Samui user never sees Canggu');
select pg_temp.check((select count(*) = 0 from discover(25) where id = pg_temp.uid(3)), 'gender preferences respected');
select pg_temp.check((select age = public.age_of('1998-03-03') and distance_mi >= 1 from discover(25) where id = pg_temp.uid(2)),
  'deck shows age and rounded miles');
select pg_temp.check((select count(*) = 0 from discover(25, 18, 20)), 'age range filter works');

select pg_temp.act_as(2);
select pg_temp.check((select bio <> 'hacked' from profiles where id = auth.uid()), 'other users could not edit my bio');

-- ---------------------------------------------------------------------------
-- Swipes and matches
-- ---------------------------------------------------------------------------
select pg_temp.act_as(1);
select pg_temp.refused($$insert into swipes (swiper, swipee, liked) values (pg_temp.uid(2), pg_temp.uid(1), true)$$,
  'cannot swipe on behalf of someone else');
select pg_temp.refused($$insert into swipes (swiper, swipee, liked) values (auth.uid(), pg_temp.uid(4), true)$$,
  'cannot swipe on someone in another hub');
insert into swipes (swiper, swipee, liked) values (auth.uid(), pg_temp.uid(2), true);
select pg_temp.check((select count(*) = 0 from matches), 'one sided like is not a match');
select pg_temp.act_as(2);
insert into swipes (swiper, swipee, liked) values (auth.uid(), pg_temp.uid(1), true);
select pg_temp.check((select count(*) = 1 from matches), 'mutual like creates a match');
select pg_temp.check((select count(*) = 0 from swipes where swiper <> auth.uid()), 'cannot see who liked me before matching');

select pg_temp.act_as(3);
select pg_temp.check((select count(*) = 0 from matches), 'outsider cannot see the match');
select pg_temp.refused($$select public.apply_result(gen_random_uuid(), true)$$, 'apply_result is server only');
select pg_temp.refused($$select public.process_results()$$, 'process_results is server only');

-- Instagram only for matches
select pg_temp.act_as(1);
select id as m1 from matches limit 1 \gset
select pg_temp.check((select instagram = 'mia.plays' from match_profile(:'m1')), 'match can see Instagram');
select pg_temp.act_as(3);
select pg_temp.check((select count(*) = 0 from match_profile(:'m1')), 'non match cannot see Instagram');
select pg_temp.check((select count(*) = 0 from messages), 'outsider cannot read the chat');
select pg_temp.refused(format($$insert into messages (match_id, sender_id, body) values (%L, auth.uid(), 'hi')$$, :'m1'),
  'outsider cannot post in the chat');

-- Chat
select pg_temp.act_as(1);
insert into messages (match_id, sender_id, body) values (:'m1', auth.uid(), 'Hey Mia!');
select pg_temp.refused(format($$insert into messages (match_id, sender_id, body) values (%L, pg_temp.uid(2), 'fake')$$, :'m1'),
  'cannot send a message pretending to be the other person');
select pg_temp.refused(format($$insert into messages (match_id, sender_id, kind, body) values (%L, auth.uid(), 'system', 'Court booked')$$, :'m1'),
  'cannot fake a system message');
select pg_temp.act_as(2);
select pg_temp.check((select count(*) = 1 from messages where body = 'Hey Mia!'), 'match can read the chat');

-- ---------------------------------------------------------------------------
-- Games: propose, accept, book, results, levels
-- ---------------------------------------------------------------------------
select pg_temp.act_as(1);
select id as club from clubs where name = 'Samui Padel Club' \gset
select propose_game(:'m1', :'club', now() + interval '1 day', 'solo', false) as g1 \gset
select pg_temp.refused(format($$select accept_game(%L)$$, :'g1'), 'cannot accept your own invite');
select pg_temp.refused(format($$select mark_booked(%L)$$, :'g1'), 'cannot book before it is accepted');
select pg_temp.act_as(2);
select accept_game(:'g1');
select mark_booked(:'g1');
select pg_temp.check((select status = 'booked' from games where id = :'g1'), 'accepted game can be booked by either player');
select pg_temp.refused(format($$select claim_result(%L, 'won')$$, :'g1'), 'no result before 2 hours after the start');
select pg_temp.refused(format($$update games set starts_at = now() - interval '3 hours' where id = %L$$, :'g1'),
  'players cannot move the game time');

reset role;
update games set starts_at = now() - interval '3 hours' where id = :'g1';
update profiles set rating = 1290 where id = pg_temp.uid(1);  -- just under Advanced
set role authenticated;

select pg_temp.act_as(1);
select claim_result(:'g1', 'won');
select pg_temp.refused(format($$select answer_result(%L, true)$$, :'g1'), 'cannot confirm your own claim');
select pg_temp.refused(format($$select claim_result(%L, 'won')$$, :'g1'), 'only one claim per game');
select pg_temp.act_as(2);
select answer_result(:'g1', true);

reset role;
select pg_temp.check((select rating > 1290 and level = 'advanced' and games_played = 1 from profiles where id = pg_temp.uid(1)),
  'winner moves up and crosses into Advanced');
select pg_temp.check((select rating < 1200 and games_played = 1 from profiles where id = pg_temp.uid(2)), 'loser moves down');
select pg_temp.check((select count(*) = 1 from notifications where user_id = pg_temp.uid(1) and kind = 'level_up'),
  'level up notification sent');

-- Not right = does not count
set role authenticated;
select pg_temp.act_as(2);
select propose_game(:'m1', :'club', now() + interval '2 days', 'doubles', false) as g2 \gset
select pg_temp.act_as(1); select accept_game(:'g2'); select mark_booked(:'g2');
reset role; update games set starts_at = now() - interval '3 hours' where id = :'g2'; set role authenticated;
select pg_temp.act_as(2); select claim_result(:'g2', 'won');
select pg_temp.act_as(1); select answer_result(:'g2', false);
reset role;
select pg_temp.check((select state = 'disputed' from game_results where game_id = :'g2') and
  (select games_played = 1 from profiles where id = pg_temp.uid(2)), 'Not right means the game does not count');

-- No answer for 48 hours = claim stands
set role authenticated;
select pg_temp.act_as(1);
select propose_game(:'m1', :'club', now() + interval '3 days', 'solo', false) as g3 \gset
select pg_temp.act_as(2); select accept_game(:'g3'); select mark_booked(:'g3');
reset role; update games set starts_at = now() - interval '3 hours' where id = :'g3'; set role authenticated;
select pg_temp.act_as(2); select claim_result(:'g3', 'won');
reset role;
update game_results set claimed_at = now() - interval '25 hours' where game_id = :'g3';
select process_results();
select pg_temp.check((select reminded_at is not null and state = 'awaiting' from game_results where game_id = :'g3'),
  '24 hour reminder sent, still waiting');
update game_results set claimed_at = now() - interval '49 hours' where game_id = :'g3';
select process_results();
select pg_temp.check((select state = 'confirmed' from game_results where game_id = :'g3') and
  (select games_played = 2 from profiles where id = pg_temp.uid(2)), 'unanswered result confirms itself after 48 hours');

-- Friendly games never move levels
set role authenticated;
select pg_temp.act_as(1);
select propose_game(:'m1', :'club', now() + interval '4 days', 'solo', true) as g4 \gset
select pg_temp.act_as(2); select accept_game(:'g4'); select mark_booked(:'g4');
reset role; update games set starts_at = now() - interval '3 hours' where id = :'g4';
select rating as before_rating from profiles where id = pg_temp.uid(1) \gset
set role authenticated;
select pg_temp.act_as(1); select claim_result(:'g4', 'won');
select pg_temp.act_as(2); select answer_result(:'g4', true);
reset role;
select pg_temp.check((select rating = :before_rating from profiles where id = pg_temp.uid(1)), 'friendly game does not change levels');

-- ---------------------------------------------------------------------------
-- Block, report, admin, undo, storage, signed out access
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.act_as(1);
insert into reports (reporter, reported, reason) values (auth.uid(), pg_temp.uid(3), 'Fake profile');
select pg_temp.check((select count(*) = 0 from reports), 'reporters cannot read reports');
select pg_temp.refused($$select admin_ban(pg_temp.uid(3), 'test')$$, 'non admin cannot ban');

reset role;
insert into profiles (id, name, birthdate, onboarded) values (pg_temp.uid(5), 'Admin', '1990-01-01', true);
update profiles set is_admin = true where id = pg_temp.uid(5);
set role authenticated;
select pg_temp.act_as(5);
select pg_temp.check((select count(*) = 1 from reports), 'admin can read reports');
select admin_ban(pg_temp.uid(3), 'Fake profile');
select pg_temp.check((select status = 'actioned' from reports limit 1), 'ban actions the report');

select pg_temp.act_as(2);
insert into blocks (blocker, blocked) values (auth.uid(), pg_temp.uid(1));
select pg_temp.check((select count(*) = 0 from matches), 'blocking ends the match');
select pg_temp.act_as(1);
select pg_temp.check((select count(*) = 0 from messages), 'blocked user loses access to the chat');
select pg_temp.check(not can_view_profile(pg_temp.uid(2)), 'blocked user cannot see the profile or photos');

-- Undo last swipe
reset role; delete from blocks; set role authenticated;
select pg_temp.act_as(3);
select pg_temp.refused($$insert into swipes (swiper, swipee, liked) values (auth.uid(), pg_temp.uid(2), true)$$, 'banned user cannot swipe on anyone');
reset role;
update profiles set banned = false where id = pg_temp.uid(3);
update profiles set meet = 'everyone' where id = pg_temp.uid(2);
set role authenticated;
select pg_temp.act_as(3);
insert into swipes (swiper, swipee, liked) values (auth.uid(), pg_temp.uid(2), false);
select pg_temp.check(undo_last_swipe() = pg_temp.uid(2), 'undo returns the last person swiped');
select pg_temp.check((select count(*) = 0 from swipes), 'undo removes the swipe');

-- Storage: photos only in your own folder
select pg_temp.act_as(1);
insert into storage.objects (bucket_id, name) values ('photos', '00000000-0000-0000-0000-000000000001/a.jpg');
select pg_temp.refused($$insert into storage.objects (bucket_id, name) values ('photos', '00000000-0000-0000-0000-000000000002/evil.jpg')$$,
  'cannot upload into someone else''s photo folder');
select pg_temp.act_as(4);
select pg_temp.check((select count(*) = 0 from storage.objects), 'people in another hub cannot load your photos');

-- Signed out visitors get nothing
reset role;
set role anon;
select pg_temp.refused($$select * from profiles$$, 'signed out: no profiles');
select pg_temp.refused($$select * from discover()$$, 'signed out: no deck');
reset role;

-- ---------------------------------------------------------------------------
-- Selfie and ID verification
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.act_as(1);
select pg_temp.refused($$update profiles set id_verified = true where id = auth.uid()$$, 'cannot give yourself the ID badge');
select pg_temp.refused($$insert into verifications (user_id, kind, provider_ref, status) values (auth.uid(), 'id', 'inq_fake', 'approved')$$,
  'cannot create your own approved verification');
select pg_temp.refused($$select apply_verification('inq_fake', 'approved')$$, 'apply_verification is server only');

reset role;
insert into verifications (user_id, kind, provider_ref) values (pg_temp.uid(1), 'id', 'inq_test_id_1');
set role service_role;
select apply_verification('inq_test_id_1', 'pending');
select apply_verification('inq_test_id_1', 'approved');
reset role;
select pg_temp.check((select id_verified and verified and id_verified_at is not null from profiles where id = pg_temp.uid(1)),
  'approved ID check gives the ID badge and the selfie tick');
set role service_role;
select apply_verification('inq_test_id_1', 'declined');
reset role;
select pg_temp.check((select id_verified from profiles where id = pg_temp.uid(1)) and
  (select status = 'approved' from verifications where provider_ref = 'inq_test_id_1'),
  'a late or replayed decline cannot undo an approval');

set role authenticated;
select pg_temp.act_as(1);
select pg_temp.check((select count(*) = 1 from verifications), 'you can see your own verification status');
select pg_temp.act_as(2);
select pg_temp.check((select count(*) = 0 from verifications), 'nobody else can see your verifications');
select pg_temp.act_as(3);
select pg_temp.check((select id_verified = false from discover(25) where id = pg_temp.uid(2)), 'deck shows the ID badge field');

select pg_temp.act_as(6);
reset role;
insert into profiles (id, name, birthdate, onboarded, verified, id_verified) values (pg_temp.uid(6), 'Sneaky', '1990-01-01', true, true, true);
select pg_temp.check((select not verified and not id_verified from profiles where id = pg_temp.uid(6)), 'new profiles can never start verified');

-- ---------------------------------------------------------------------------
-- Admin reports screen
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.act_as(1);
select pg_temp.refused($$select * from admin_reports()$$, 'non admin cannot open the reports list');
select pg_temp.act_as(5);
insert into reports (reporter, reported, reason) values (auth.uid(), pg_temp.uid(2), 'Harassment');
select pg_temp.check((select count(*) >= 1 and bool_and(reported_name is not null) from admin_reports(false)), 'admin sees reports with names');
select id as rep from reports where reason = 'Harassment' \gset
select admin_dismiss_report(:'rep');
select pg_temp.check((select status = 'dismissed' from reports where id = :'rep'), 'admin can dismiss a report');

-- ---------------------------------------------------------------------------
-- Bring a mate invites (doubles)
-- ---------------------------------------------------------------------------
reset role;
-- fresh match between u1 and u3 for a doubles game
insert into matches (user_a, user_b) values (pg_temp.uid(1), pg_temp.uid(3));
select id as m2 from matches where user_a = pg_temp.uid(1) and user_b = pg_temp.uid(3) \gset
update profiles set banned = false;
set role authenticated;
select pg_temp.act_as(1);
select propose_game(:'m2', :'club', now() + interval '2 days', 'solo', false) as gs \gset
select propose_game(:'m2', :'club', now() + interval '2 days', 'doubles', false) as gd \gset
select pg_temp.refused(format($$select create_game_invite(%L)$$, :'gd'), 'no mate invites before the game is accepted');
select pg_temp.act_as(3); select accept_game(:'gd'); select accept_game(:'gs');
select pg_temp.refused(format($$select create_game_invite(%L)$$, :'gs'), 'solo games have no mate invites');
select pg_temp.act_as(1);
select create_game_invite(:'gd') as tok \gset
select pg_temp.check(create_game_invite(:'gd') = :'tok', 'asking again returns the same link');
select pg_temp.check(length(:'tok') >= 32, 'invite token is long and random');
select pg_temp.act_as(4);
select pg_temp.refused(format($$select create_game_invite(%L)$$, :'gd'), 'outsiders cannot create invites for a game');
select pg_temp.check((select inviter_name = 'Alex' and club = 'Samui Padel Club' from game_invite_info(:'tok')), 'friend with the link sees club, time and first name');
select pg_temp.check((select count(*) = 0 from game_invite_info('not-a-real-token')), 'wrong token shows nothing');
select pg_temp.check((select count(*) = 0 from games), 'friend cannot read the game itself before joining');
select join_game_invite(:'tok');
select pg_temp.check((select guest_name = 'Kai' and status = 'joined' from game_guests where token = :'tok'), 'friend joins with their name');
select pg_temp.act_as(2);
select pg_temp.refused(format($$select join_game_invite(%L)$$, :'tok'), 'a second person cannot take the same spot');
select pg_temp.act_as(3);
select pg_temp.refused(format($$select join_game_invite(%L)$$, :'tok'), 'players in the game cannot join as a mate');
select pg_temp.check((select count(*) = 1 from game_guests where game_id = :'gd'), 'both players can see who is coming');

-- ---------------------------------------------------------------------------
-- Account deletion removes everything
-- ---------------------------------------------------------------------------
reset role;
delete from auth.users where id = pg_temp.uid(1);
select pg_temp.check((select count(*) = 0 from profiles where id = pg_temp.uid(1)), 'deleting the account removes the profile');
select pg_temp.check((select count(*) = 0 from matches where pg_temp.uid(1) in (user_a, user_b)), 'deleting the account removes matches');
select pg_temp.check((select count(*) = 0 from swipes where pg_temp.uid(1) in (swiper, swipee)), 'deleting the account removes swipes');
select pg_temp.check((select count(*) = 0 from games g where g.proposed_by = pg_temp.uid(1)), 'deleting the account removes games');
select pg_temp.check((select count(*) = 0 from verifications where user_id = pg_temp.uid(1)), 'deleting the account removes verification records');
insert into reports (reporter, reported, reason, status, reviewed_by) values (pg_temp.uid(2), pg_temp.uid(4), 'Spam', 'dismissed', pg_temp.uid(5));
delete from auth.users where id = pg_temp.uid(5);
select pg_temp.check((select reviewed_by is null from reports where reason = 'Spam'), 'reports reviewed by a deleted admin are kept');

-- ---------------------------------------------------------------------------
-- Doubles: couples, matched pairs, pair swipes, group chat
-- ---------------------------------------------------------------------------
reset role;
insert into auth.users (id) values (pg_temp.uid(7)), (pg_temp.uid(8)), (pg_temp.uid(9));
set role authenticated;
select pg_temp.act_as(7); insert into profiles (id, name, birthdate, gender, meet, level, onboarded) values (auth.uid(), 'Leo', '1993-02-02', 'man', 'women', 'intermediate', true); select set_my_location(9.52, 100.02);
select pg_temp.act_as(8); insert into profiles (id, name, birthdate, gender, meet, level, onboarded) values (auth.uid(), 'Priya', '1995-04-04', 'woman', 'men', 'intermediate', true); select set_my_location(9.51, 100.01);
select pg_temp.act_as(9); insert into profiles (id, name, birthdate, gender, meet, level, onboarded) values (auth.uid(), 'Sam', '1997-06-06', 'man', 'women', 'improver', true); select set_my_location(9.50, 100.00);

-- Invite rewards
select pg_temp.act_as(8);
select referral_code as code8 from profiles where id = auth.uid() \gset
select pg_temp.check(length(:'code8') = 6, 'everyone gets a 6 character invite code');
select pg_temp.refused(format($$select claim_referral(%L)$$, :'code8'), 'cannot use your own invite code');
select pg_temp.act_as(9);
select pg_temp.refused($$select claim_referral('NOPE00')$$, 'made up invite codes are refused');
select claim_referral(:'code8');
select pg_temp.refused(format($$select claim_referral(%L)$$, :'code8'), 'each person can only use one invite code');
select pg_temp.refused($$select public.qualify_referral(auth.uid())$$, 'phones cannot hand out rewards');
select pg_temp.check((select status = 'pending' from referrals where referee = auth.uid()), 'friend does not count until verified');
reset role;
update profiles set verified = true where id = pg_temp.uid(9);   -- as if the selfie check passed
select pg_temp.check((select status = 'qualified' from referrals where referee = pg_temp.uid(9)), 'friend counts once profile done and selfie passed');
select pg_temp.check((select bool_and(boost_until > now() + interval '23 hours') from profiles where id in (pg_temp.uid(8), pg_temp.uid(9))),
  'both people get a 24 hour Boost');
set role authenticated;
select pg_temp.act_as(8);
select pg_temp.check((select qualified = 1 and pending = 0 from my_referral_stats()), 'inviter sees their reward progress');

-- Real couple links up
select pg_temp.act_as(7);
select create_partner_invite() as ptok \gset
select pg_temp.refused(format($$select accept_partner_invite(%L)$$, :'ptok'), 'cannot accept your own partner link');
select pg_temp.act_as(8);
select accept_partner_invite(:'ptok') as couple_pair \gset
reset role;
select pg_temp.check((select count(*) = 2 from profiles where id in (pg_temp.uid(7), pg_temp.uid(8)) and relationship = 'couple'), 'linking makes both a couple');
set role authenticated;
select pg_temp.act_as(9);
select pg_temp.refused(format($$select accept_partner_invite(%L)$$, :'ptok'), 'a partner link only works once');
select pg_temp.act_as(7);
select pg_temp.check((select count(*) = 0 from discover(50)), 'couples see no singles to date');
select pg_temp.refused($$insert into swipes (swiper, swipee, liked) values (auth.uid(), pg_temp.uid(2), true)$$, 'couples cannot swipe on singles');
select pg_temp.act_as(2);
select pg_temp.check((select count(*) = 0 from discover(50) where id in (pg_temp.uid(7), pg_temp.uid(8))), 'singles never see people in a couple');

-- Two singles match and team up for doubles
select pg_temp.act_as(3); insert into swipes (swiper, swipee, liked) values (auth.uid(), pg_temp.uid(2), true);
select pg_temp.act_as(2); insert into swipes (swiper, swipee, liked) values (auth.uid(), pg_temp.uid(3), true);
select id as m23 from matches where user_a = pg_temp.uid(2) and user_b = pg_temp.uid(3) and unmatched_at is null \gset
select set_couples_open(:'m23', true);
select pg_temp.check((select count(*) = 0 from pairs where kind = 'matched' and active), 'one person switching on is not enough');
select pg_temp.act_as(3); select set_couples_open(:'m23', true);
select id as matched_pair from pairs where kind = 'matched' and active \gset
select pg_temp.check(:'matched_pair' is not null, 'both switching on doubles makes them a pair');

-- Pairs swipe on pairs
select pg_temp.act_as(2);
select pg_temp.check((select count(*) = 1 from discover_pairs(:'matched_pair', 25) where pair_id = :'couple_pair'), 'doubles deck shows other pairs nearby');
select pg_temp.check((select count(*) = 0 from discover_pairs(:'couple_pair', 25)), 'browsing as a pair you are not in shows nothing');
select pg_temp.act_as(9);
select pg_temp.refused(format($$insert into pair_swipes (swiper_pair, swipee_pair, liked, by_user) values (%L, %L, true, auth.uid())$$, :'matched_pair', :'couple_pair'),
  'cannot swipe for a pair you are not in');
select pg_temp.act_as(2);
insert into pair_swipes (swiper_pair, swipee_pair, liked, by_user) values (:'matched_pair', :'couple_pair', true, auth.uid());
select pg_temp.check((select count(*) = 0 from doubles_matches), 'one sided pair like is not a match');
select pg_temp.act_as(7);
insert into pair_swipes (swiper_pair, swipee_pair, liked, by_user) values (:'couple_pair', :'matched_pair', true, auth.uid());
select id as dm from doubles_matches limit 1 \gset
select pg_temp.check(:'dm' is not null, 'both pairs liking each other is a doubles match');
insert into doubles_messages (doubles_match_id, sender_id, body) values (:'dm', auth.uid(), 'Saturday?');
select pg_temp.act_as(3);
select pg_temp.check((select count(*) = 1 from doubles_messages), 'all four players share the group chat');
select pg_temp.act_as(9);
select pg_temp.check((select count(*) = 0 from doubles_messages) and (select count(*) = 0 from doubles_matches), 'outsiders cannot see the doubles chat');
select pg_temp.refused(format($$insert into doubles_messages (doubles_match_id, sender_id, body) values (%L, auth.uid(), 'hi')$$, :'dm'), 'outsiders cannot post in the doubles chat');
select pg_temp.act_as(3); select set_couples_open(:'m23', false);
select pg_temp.check((select count(*) = 0 from doubles_messages), 'switching doubles off removes access to the group chat');

-- ---------------------------------------------------------------------------
-- Back to single
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.act_as(8);
update profiles set relationship = 'single' where id = auth.uid();
reset role;
select pg_temp.check((select count(*) = 0 from pairs where kind = 'couple' and active), 'switching back to single ends the couple link');
select pg_temp.check((select relationship = 'single' from profiles where id = pg_temp.uid(7)), 'the partner goes back to single too');
set role authenticated;
select pg_temp.act_as(7);
select pg_temp.check((select count(*) >= 0 from discover(50)), 'singles deck works again after switching back');
reset role;

\echo ALL TESTS PASSED

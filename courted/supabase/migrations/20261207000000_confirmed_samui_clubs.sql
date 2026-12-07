-- Koh Samui: the six clubs confirmed by the founders replace the starter
-- placeholders. Bookings go to each club's own website or WhatsApp.
-- (Canggu clubs stay as placeholders until they are confirmed.)

delete from public.clubs c
 where c.hub_id = 'samui'
   and c.name in ('Samui Padel Club', 'Bophut Padel', 'Chaweng Courts', 'Lamai Padel House')
   and not exists (select 1 from public.games g where g.club_id = c.id);

insert into public.clubs (hub_id, name, area, website, whatsapp, phone) values
  ('samui', 'Padel Tropical', 'Bophut', 'https://padeltropical.com', '66826400740', null),
  ('samui', 'Padel Samui', 'Choeng Mon', 'https://www.padelsamui.com/', '66804870878', null),
  ('samui', 'Prime Padel Samui', 'Bophut', 'https://primepadelsamui.com', null, null),
  ('samui', 'Bantai Padel', 'Maenam', 'https://openresa.com/club/BantaiPadelSamui', null, null),
  ('samui', 'Padel Paradise Lamai', 'Lamai', null, '66801268250', null),
  ('samui', 'Success Padel Samui', 'Bophut', 'https://successpadelandpilatessamui.com/padel/', null, null)
on conflict (hub_id, name) do update
  set area = excluded.area, website = excluded.website, whatsapp = excluded.whatsapp, phone = excluded.phone;

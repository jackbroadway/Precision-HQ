-- Bookings go through each club's own website (no Playtomic).
-- Website is the main way to book; WhatsApp and phone stay as optional backups.
alter table public.clubs drop column if exists playtomic_url;

-- Placeholder websites for the starter clubs: replace with each club's real booking page.
update public.clubs set website = 'https://example.com' where website is null;

// SAMPLE DATA ONLY. Fake players and couples so the app can be tried before
// the real backend is connected. Koh Samui clubs are real and confirmed;
// Canggu clubs are still PLACEHOLDERS until confirmed.

import type { Club, LocationId, PadelLevel, Pair, Player } from '@/types/models';

export const LOCATIONS: Record<LocationId, { name: string; short: string; clubs: Club[] }> = {
  samui: {
    name: 'Koh Samui',
    short: 'Samui',
    // Confirmed by the founders (club list spreadsheet).
    clubs: [
      { name: 'Padel Tropical', area: 'Bophut', website: 'https://padeltropical.com', whatsapp: '66826400740' },
      { name: 'Padel Samui', area: 'Choeng Mon', website: 'https://www.padelsamui.com/', whatsapp: '66804870878' },
      { name: 'Prime Padel Samui', area: 'Bophut', website: 'https://primepadelsamui.com' },
      { name: 'Bantai Padel', area: 'Maenam', website: 'https://openresa.com/club/BantaiPadelSamui' },
      { name: 'Padel Paradise Lamai', area: 'Lamai', whatsapp: '66801268250' },
      { name: 'Success Padel Samui', area: 'Bophut', website: 'https://successpadelandpilatessamui.com/padel/' },
    ],
  },
  canggu: {
    name: 'Canggu, Bali',
    short: 'Canggu',
    clubs: [
      { name: 'Canggu Padel Club', area: 'Canggu', website: 'https://example.com', whatsapp: '62800000001' },
      { name: 'Berawa Padel', area: 'Berawa', website: 'https://example.com', whatsapp: '62800000002' },
      { name: 'Pererenan Courts', area: 'Pererenan', website: 'https://example.com', phone: '62800000003' },
      { name: 'Padel Bali Umalas', area: 'Umalas', website: 'https://example.com', whatsapp: '62800000004' },
    ],
  },
};

export const ALL_CLUBS: Club[] = Object.values(LOCATIONS).flatMap((l) => l.clubs);
export const clubByName = (name: string) => ALL_CLUBS.find((c) => c.name === name);

export const LEVELS: { id: PadelLevel; label: string; blurb: string }[] = [
  { id: 'beginner', label: 'Beginner', blurb: 'Just picked up a racket' },
  { id: 'improver', label: 'Improver', blurb: 'Can rally, still learning the walls' },
  { id: 'intermediate', label: 'Intermediate', blurb: 'Solid game, play most weeks' },
  { id: 'advanced', label: 'Advanced', blurb: 'Competitive, tournaments, the lot' },
];

export const levelLabel = (l: PadelLevel) => LEVELS.find((x) => x.id === l)?.label ?? l;

/**
 * PREVIEW ONLY placeholder photos (free Unsplash portraits) so cards look real
 * in the demo. These are not real users and are never shown with real accounts.
 */
const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}?w=900&h=1125&fit=crop&crop=faces&q=80`;
/** Same picture, zoomed in: gives sample players a second photo to swipe through. */
const unsplashClose = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=900&h=1125&fit=crop&crop=focalpoint&fp-x=0.5&fp-y=0.32&fp-z=1.8&q=80`;

const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export const PLAYERS: Player[] = [
  {
    id: 'p1', name: 'Mia', age: 27, gender: 'woman', from: '🇦🇺 Australia', level: 'intermediate', rating: 1220,
    location: 'samui', distanceMi: 1, homeClubs: ['Padel Tropical', 'Prime Padel Samui'],
    availability: ['Tue Evening', 'Thu Evening', 'Sat Morning'], inTownUntil: inDays(24), verified: true, idVerified: true,
    gradient: ['#FF7A59', '#7B2CBF'], photos: [unsplash('1494790108377-be9c29b29330'), unsplashClose('1494790108377-be9c29b29330')], instagram: 'mia.plays.padel', likesYou: true,
    bio: 'Designer working remote. Will trade a smoothie bowl for a good lob.',
    prompt: { q: 'My signature shot', a: 'The bandeja. Ask me to show you.' },
  },
  {
    id: 'p2', name: 'Lucas', age: 31, gender: 'man', from: '🇧🇷 Brazil', level: 'advanced', rating: 1420,
    location: 'samui', distanceMi: 3, homeClubs: ['Padel Samui'],
    availability: ['Mon Morning', 'Wed Evening', 'Sat Morning', 'Sun Morning'], inTownUntil: null, verified: true, idVerified: true,
    gradient: ['#00C9A7', '#1D3557'], photos: [unsplash('1507003211169-0a1dd7228f2d'), unsplashClose('1507003211169-0a1dd7228f2d')], instagram: 'lucas.coach', likesYou: true,
    bio: 'Coach by day, sunset chaser by night. I live here, so ask me for spots.',
    prompt: { q: 'Perfect first date', a: 'Early game, then coconut on the beach.' },
  },
  {
    id: 'p3', name: 'Sofia', age: 29, gender: 'woman', from: '🇪🇸 Spain', level: 'advanced', rating: 1460,
    location: 'samui', distanceMi: 4, homeClubs: ['Padel Paradise Lamai', 'Padel Tropical'],
    availability: ['Thu Evening', 'Fri Evening', 'Sun Morning'], inTownUntil: inDays(60), verified: true, idVerified: false,
    gradient: ['#F72585', '#3A0CA3'], photos: [unsplash('1438761681033-6461ffad8d80'), unsplashClose('1438761681033-6461ffad8d80')], instagram: 'sofi.bandeja', likesYou: false,
    bio: 'Grew up on padel courts in Madrid. Be warned.',
    prompt: { q: 'Looking for', a: 'Someone who laughs when they miss.' },
  },
  {
    id: 'p4', name: 'Jack', age: 26, gender: 'man', from: '🇬🇧 UK', level: 'improver', rating: 980,
    location: 'samui', distanceMi: 2, homeClubs: ['Prime Padel Samui'],
    availability: ['Tue Evening', 'Sat Morning', 'Sat Afternoon'], inTownUntil: inDays(14), verified: false, idVerified: false,
    gradient: ['#4361EE', '#4CC9F0'], photos: [unsplash('1500648767791-00dcc994a43e'), unsplashClose('1500648767791-00dcc994a43e')], likesYou: true,
    bio: 'Two weeks on the island. Bring a mate, I will bring mine. Double Date Doubles?',
    prompt: { q: 'Green flag', a: 'You call your own shots out.' },
  },
  {
    id: 'p5', name: 'Ana', age: 33, gender: 'woman', from: '🇵🇹 Portugal', level: 'intermediate', rating: 1180,
    location: 'samui', distanceMi: 6, homeClubs: ['Padel Samui', 'Padel Tropical'],
    availability: ['Mon Evening', 'Thu Evening', 'Sun Afternoon'], inTownUntil: inDays(40), verified: true, idVerified: false,
    gradient: ['#FFB703', '#FB5607'], photos: [unsplash('1534528741775-53994a69daeb'), unsplashClose('1534528741775-53994a69daeb')], instagram: 'ana.on.court', likesYou: true,
    bio: 'Product lead, yoga at 7, padel at 6. Yes, pm.',
    prompt: { q: 'After the match', a: 'Thai food and a long chat.' },
  },
  {
    id: 'p6', name: 'Noah', age: 28, gender: 'man', from: '🇳🇱 Netherlands', level: 'intermediate', rating: 1150,
    location: 'samui', distanceMi: 3, homeClubs: ['Padel Tropical'],
    availability: ['Tue Evening', 'Thu Evening'], inTownUntil: inDays(30), verified: true, idVerified: false,
    gradient: ['#06D6A0', '#118AB2'], photos: [unsplash('1506794778202-cad84cf45f1d'), unsplashClose('1506794778202-cad84cf45f1d')], likesYou: false,
    bio: 'Builds startups, breaks rackets. Only one of those on purpose.',
    prompt: { q: 'Unpopular opinion', a: 'Glass walls are your friend.' },
  },
  {
    id: 'p9', name: 'Elena', age: 30, gender: 'woman', from: '🇮🇹 Italy', level: 'intermediate', rating: 1260,
    location: 'samui', distanceMi: 2, homeClubs: ['Padel Tropical'],
    availability: ['Tue Evening', 'Sat Morning'], inTownUntil: inDays(18), verified: true, idVerified: true,
    gradient: ['#FF006E', '#FFBE0B'], photos: [unsplash('1544005313-94ddf0286df2'), unsplashClose('1544005313-94ddf0286df2')], instagram: 'elena.smash', likesYou: true,
    bio: 'Architect on sabbatical. Competitive, but I buy the drinks after.',
    prompt: { q: 'My padel crime', a: 'Celebrating a point I did not win.' },
  },
  {
    id: 'p10', name: 'Tom', age: 34, gender: 'man', from: '🇮🇪 Ireland', level: 'intermediate', rating: 1190,
    location: 'samui', distanceMi: 18, homeClubs: ['Padel Paradise Lamai'],
    availability: ['Sat Afternoon', 'Sun Afternoon'], inTownUntil: null, verified: true, idVerified: false,
    gradient: ['#2EC4B6', '#011627'], photos: [unsplash('1472099645785-5658abf4ff4e'), unsplashClose('1472099645785-5658abf4ff4e')], likesYou: true,
    bio: 'Run a dive shop down south. Worth the drive, I promise.',
    prompt: { q: 'Best island spot', a: 'Lamai at sunset, after a long rally.' },
  },
  {
    id: 'p7', name: 'Chloe', age: 25, gender: 'woman', from: '🇫🇷 France', level: 'beginner', rating: 820,
    location: 'canggu', distanceMi: 2, homeClubs: ['Canggu Padel Club'],
    availability: ['Wed Morning', 'Sat Morning'], inTownUntil: inDays(21), verified: true, idVerified: false,
    gradient: ['#E63946', '#F1A208'], photos: [unsplash('1517841905240-472988babdf9'), unsplashClose('1517841905240-472988babdf9')], likesYou: true,
    bio: 'New to padel, very into it. Teach me something?',
    prompt: { q: 'Ideal Sunday', a: 'Surf, padel, nap. Repeat.' },
  },
  {
    id: 'p8', name: 'Kai', age: 30, gender: 'man', from: '🇺🇸 USA', level: 'advanced', rating: 1380,
    location: 'canggu', distanceMi: 1, homeClubs: ['Berawa Padel', 'Canggu Padel Club'],
    availability: ['Mon Evening', 'Wed Evening', 'Fri Evening'], inTownUntil: inDays(90), verified: true, idVerified: true,
    gradient: ['#8338EC', '#3A86FF'], photos: [unsplash('1519085360753-af0119f7cbe7'), unsplashClose('1519085360753-af0119f7cbe7')], likesYou: true,
    bio: 'Ex tennis player, now padel convert. Coffee snob.',
    prompt: { q: 'You will win me over with', a: 'A good drop shot and better banter.' },
  },
];

export const playerById = (id: string) => PLAYERS.find((p) => p.id === id);

/** Pairs in the Doubles deck: matched singles and real couples. */
export const PAIRS: Pair[] = [
  {
    id: 'c1', kind: 'couple', names: ['Priya', 'Leo'], ages: [29, 31], levels: ['intermediate', 'intermediate'],
    gradients: [['#FF8FAB', '#C9184A'], ['#48CAE4', '#023E8A']], photos: [unsplash('1524504388940-b1c1722653e1'), unsplash('1539571696357-5a69c17a67c6')], location: 'samui', distanceMi: 2,
    club: 'Padel Tropical', availability: 'Weekend mornings', note: 'Together 3 years, looking for a fun rivalry', verified: true, likesYou: true,
  },
  {
    id: 'c2', kind: 'matched', names: ['Emma', 'Diego'], ages: [27, 30], levels: ['advanced', 'advanced'],
    gradients: [['#FFD166', '#EF476F'], ['#06D6A0', '#073B4C']], photos: [unsplash('1488426862026-3ee34a7d66df'), unsplash('1492562080023-ab3db95bfbce')], location: 'samui', distanceMi: 4,
    club: 'Padel Samui', availability: 'Weekday evenings', note: 'Matched here last month. Serious on court, tacos after', verified: true, likesYou: true,
  },
  {
    id: 'c3', kind: 'couple', names: ['Hannah', 'Sam'], ages: [33, 34], levels: ['improver', 'beginner'],
    gradients: [['#CDB4DB', '#7B2CBF'], ['#F4A261', '#E76F51']], photos: [unsplash('1531123897727-8f129e1688ce'), unsplash('1504257432389-52343af06ae3')], location: 'samui', distanceMi: 6,
    club: 'Prime Padel Samui', availability: 'Saturday afternoons', note: 'Still learning, all about the good vibes', verified: false, likesYou: false,
  },
  {
    id: 'c5', kind: 'matched', names: ['Lily', 'Max'], ages: [25, 28], levels: ['intermediate', 'improver'],
    gradients: [['#B5E48C', '#168AAD'], ['#F9844A', '#9D4EDD']], photos: [unsplash('1529626455594-4ff0802cfb7e'), unsplash('1531427186611-ecfd6d936c79')], location: 'samui', distanceMi: 3,
    club: 'Padel Paradise Lamai', availability: 'Sunset sessions', note: 'Second date was padel, now we want a rival couple', verified: true, likesYou: true,
  },
  {
    id: 'c4', kind: 'couple', names: ['Zoe', 'Marco'], ages: [30, 32], levels: ['intermediate', 'intermediate'],
    gradients: [['#90E0EF', '#0077B6'], ['#FFB4A2', '#B5838D']], photos: [unsplash('1580489944761-15a19d654956'), unsplash('1599566150163-29194dcaad36')], location: 'canggu', distanceMi: 2,
    club: 'Berawa Padel', availability: 'Sunrise sessions', note: 'Canggu locals, we know the best courts', verified: true, likesYou: true,
  },
];

export const pairById = (id: string) => PAIRS.find((p) => p.id === id);

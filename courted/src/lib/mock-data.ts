// SAMPLE DATA ONLY. Fake players so the app can be tried before the real
// Supabase backend exists. Delete once profiles come from the database.

import type { LocationId, PadelLevel, Player } from '@/types/models';

export const LOCATIONS: Record<LocationId, { name: string; short: string; clubs: string[] }> = {
  samui: {
    name: 'Koh Samui',
    short: 'Samui',
    clubs: ['Samui Padel Club', 'Bophut Padel', 'Chaweng Courts', 'Lamai Padel House'],
  },
  canggu: {
    name: 'Canggu, Bali',
    short: 'Canggu',
    clubs: ['Canggu Padel Club', 'Berawa Padel', 'Pererenan Courts', 'Padel Bali Umalas'],
  },
};

export const LEVELS: { id: PadelLevel; label: string; blurb: string }[] = [
  { id: 'beginner', label: 'Beginner', blurb: 'Just picked up a racket' },
  { id: 'improver', label: 'Improver', blurb: 'Can rally, still learning the walls' },
  { id: 'intermediate', label: 'Intermediate', blurb: 'Solid game, play most weeks' },
  { id: 'advanced', label: 'Advanced', blurb: 'Competitive, tournaments, the lot' },
];

export const levelLabel = (l: PadelLevel) => LEVELS.find((x) => x.id === l)?.label ?? l;

const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export const PLAYERS: Player[] = [
  {
    id: 'p1', name: 'Mia', age: 27, gender: 'woman', from: '🇦🇺 Australia', level: 'intermediate',
    location: 'samui', distanceKm: 2, homeClubs: ['Samui Padel Club', 'Bophut Padel'],
    availability: ['Tue Evening', 'Thu Evening', 'Sat Morning'], inTownUntil: inDays(24), verified: true,
    gradient: ['#FF7A59', '#7B2CBF'], likesYou: true,
    bio: 'Designer working remote. Will trade a smoothie bowl for a good lob.',
    prompt: { q: 'My signature shot', a: 'The bandeja. Ask me to show you.' },
  },
  {
    id: 'p2', name: 'Lucas', age: 31, gender: 'man', from: '🇧🇷 Brazil', level: 'advanced',
    location: 'samui', distanceKm: 4, homeClubs: ['Chaweng Courts'],
    availability: ['Mon Morning', 'Wed Evening', 'Sat Morning', 'Sun Morning'], inTownUntil: null, verified: true,
    gradient: ['#00C9A7', '#1D3557'], likesYou: true,
    bio: 'Coach by day, sunset chaser by night. I live here, so ask me for spots.',
    prompt: { q: 'Perfect first date', a: 'Early game, then coconut on the beach.' },
  },
  {
    id: 'p3', name: 'Sofia', age: 29, gender: 'woman', from: '🇪🇸 Spain', level: 'advanced',
    location: 'samui', distanceKm: 6, homeClubs: ['Lamai Padel House', 'Samui Padel Club'],
    availability: ['Thu Evening', 'Fri Evening', 'Sun Morning'], inTownUntil: inDays(60), verified: true,
    gradient: ['#F72585', '#3A0CA3'], likesYou: false,
    bio: 'Grew up on padel courts in Madrid. Be warned.',
    prompt: { q: 'Looking for', a: 'Someone who laughs when they miss.' },
  },
  {
    id: 'p4', name: 'Jack', age: 26, gender: 'man', from: '🇬🇧 UK', level: 'improver',
    location: 'samui', distanceKm: 3, homeClubs: ['Bophut Padel'],
    availability: ['Tue Evening', 'Sat Morning', 'Sat Afternoon'], inTownUntil: inDays(14), verified: false,
    gradient: ['#4361EE', '#4CC9F0'], likesYou: true,
    bio: 'Two weeks on the island. Bring a mate, I will bring mine. Double Date Doubles?',
    prompt: { q: 'Green flag', a: 'You call your own shots out.' },
  },
  {
    id: 'p5', name: 'Ana', age: 33, gender: 'woman', from: '🇵🇹 Portugal', level: 'intermediate',
    location: 'samui', distanceKm: 9, homeClubs: ['Chaweng Courts', 'Samui Padel Club'],
    availability: ['Mon Evening', 'Thu Evening', 'Sun Afternoon'], inTownUntil: inDays(40), verified: true,
    gradient: ['#FFB703', '#FB5607'], likesYou: true,
    bio: 'Product lead, yoga at 7, padel at 6. Yes, pm.',
    prompt: { q: 'After the match', a: 'Thai food and a long chat.' },
  },
  {
    id: 'p6', name: 'Noah', age: 28, gender: 'man', from: '🇳🇱 Netherlands', level: 'intermediate',
    location: 'samui', distanceKm: 5, homeClubs: ['Samui Padel Club'],
    availability: ['Tue Evening', 'Thu Evening'], inTownUntil: inDays(30), verified: true,
    gradient: ['#06D6A0', '#118AB2'], likesYou: false,
    bio: 'Builds startups, breaks rackets. Only one of those on purpose.',
    prompt: { q: 'Unpopular opinion', a: 'Glass walls are your friend.' },
  },
  {
    id: 'p7', name: 'Chloe', age: 25, gender: 'woman', from: '🇫🇷 France', level: 'beginner',
    location: 'canggu', distanceKm: 3, homeClubs: ['Canggu Padel Club'],
    availability: ['Wed Morning', 'Sat Morning'], inTownUntil: inDays(21), verified: true,
    gradient: ['#E63946', '#F1A208'], likesYou: true,
    bio: 'New to padel, very into it. Teach me something?',
    prompt: { q: 'Ideal Sunday', a: 'Surf, padel, nap. Repeat.' },
  },
  {
    id: 'p8', name: 'Kai', age: 30, gender: 'man', from: '🇺🇸 USA', level: 'advanced',
    location: 'canggu', distanceKm: 2, homeClubs: ['Berawa Padel', 'Canggu Padel Club'],
    availability: ['Mon Evening', 'Wed Evening', 'Fri Evening'], inTownUntil: inDays(90), verified: true,
    gradient: ['#8338EC', '#3A86FF'], likesYou: true,
    bio: 'Ex tennis player, now padel convert. Coffee snob.',
    prompt: { q: 'You will win me over with', a: 'A good drop shot and better banter.' },
  },
];

export const playerById = (id: string) => PLAYERS.find((p) => p.id === id);

// App level shapes. A Player is what ANOTHER user is allowed to see:
// distance and age only, never exact location, date of birth, phone or email.

export type PadelLevel = 'beginner' | 'improver' | 'intermediate' | 'advanced';
export type Gender = 'man' | 'woman' | 'nonbinary';
export type MeetPreference = 'men' | 'women' | 'everyone';
export type Day = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
export type DayPart = 'Morning' | 'Afternoon' | 'Evening';
export type Slot = `${Day} ${DayPart}`;
export type LocationId = 'samui' | 'canggu';

export type Player = {
  id: string;
  name: string;
  age: number;
  gender: Gender;
  from: string; // country flag + name, e.g. "🇦🇺 Australia"
  bio: string;
  level: PadelLevel;
  location: LocationId;
  distanceKm: number;
  homeClubs: string[];
  availability: Slot[];
  inTownUntil: string | null; // ISO date, null = lives here
  verified: boolean;
  gradient: [string, string];
  likesYou: boolean; // demo only: decides if a right swipe becomes a match
  prompt: { q: string; a: string };
};

export type MyProfile = {
  name: string;
  gender: Gender | null;
  meet: MeetPreference | null;
  level: PadelLevel | null;
  location: LocationId;
  homeClubs: string[];
  availability: Slot[];
  inTownUntil: string | null;
  nextStop: string;
  bio: string;
};

export type GameMode = 'solo' | 'doubles';
export type GameStatus = 'pending' | 'accepted' | 'countered';

export type GameProposal = {
  club: string;
  date: string; // ISO date
  time: string; // "6pm"
  mode: GameMode;
  status: GameStatus;
};

export type Message =
  | { id: string; from: 'me' | 'them'; at: number; kind: 'text'; text: string }
  | { id: string; from: 'me' | 'them'; at: number; kind: 'game'; game: GameProposal };

export type Match = {
  id: string;
  playerId: string;
  createdAt: number;
  unread: boolean;
};

export type Filters = {
  maxDistanceKm: number;
  levels: PadelLevel[];
  sameDatesOnly: boolean;
};

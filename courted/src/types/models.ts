// App level shapes. A Player is what ANOTHER user is allowed to see:
// distance and age only, never exact location, date of birth, phone or email.
// Instagram is only shown once you have matched.

export type PadelLevel = 'beginner' | 'improver' | 'intermediate' | 'advanced';
export type Gender = 'man' | 'woman' | 'nonbinary';
export type MeetPreference = 'men' | 'women' | 'everyone';
export type Day = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
export type DayPart = 'Morning' | 'Afternoon' | 'Evening';
export type Slot = `${Day} ${DayPart}`;
export type LocationId = 'samui' | 'canggu';

export type Club = {
  name: string;
  area: string;
  // How the club takes bookings. Any of these may be missing.
  website?: string; // the club's own booking page (main way to book)
  whatsapp?: string; // international number, digits only
  phone?: string; // international number, digits only
};

export type Player = {
  id: string;
  name: string;
  age: number;
  gender: Gender;
  from: string; // flag + country
  bio: string;
  level: PadelLevel;
  rating: number; // hidden skill score (server side in the real app)
  location: LocationId;
  distanceMi: number;
  homeClubs: string[];
  availability: Slot[];
  inTownUntil: string | null; // ISO date, null = lives here
  verified: boolean; // selfie check passed (blue tick)
  idVerified: boolean; // ID check passed (gold badge)
  gradient: [string, string];
  photos: string[];
  instagram?: string;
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
  photos: string[]; // local URIs for now, Supabase Storage later
  instagram: string;
  verified: boolean; // set by the server only
  idVerified: boolean; // set by the server only
  relationship: 'single' | 'couple'; // couples only play doubles
};

export type GameMode = 'solo' | 'doubles';

/**
 * pending   invite sent, waiting for the other person
 * countered replaced by a new suggested time
 * accepted  both agreed, someone needs to book the court
 * booked    court booked, game confirmed for both
 */
export type GameStatus = 'pending' | 'countered' | 'accepted' | 'booked';

export type GameResult = {
  claimedBy: 'me' | 'them';
  outcome: 'won' | 'lost'; // from the claimer's point of view
  claimedAt: number;
  state: 'awaiting' | 'confirmed' | 'disputed';
  ratingChange?: number; // my change once confirmed
};

export type GameProposal = {
  club: string;
  date: string; // ISO date
  time: string; // "6pm"
  mode: GameMode;
  friendly: boolean; // friendly games never touch levels
  status: GameStatus;
  bookedBy?: 'me' | 'them';
  startAt?: number; // ms, set when booked (demo can fast forward it)
  result?: GameResult;
  // Double Date Doubles: the friend each player brings
  myMate?: Mate;
  theirMate?: Mate;
};

export type Mate = { status: 'invited' | 'joined'; name?: string; link?: string };

export type GameDraft = Pick<GameProposal, 'club' | 'date' | 'time' | 'mode' | 'friendly'>;

export type Message =
  | { id: string; from: 'me' | 'them'; at: number; kind: 'text'; text: string }
  | { id: string; from: 'me' | 'them'; at: number; kind: 'game'; game: GameProposal }
  | { id: string; from: 'system'; at: number; kind: 'system'; text: string };

export type Match = {
  id: string;
  playerId: string;
  createdAt: number;
  unread: boolean;
  couplesOpen: boolean; // this pair is open to Double Date Doubles with other couples
};

/** Two people who play doubles together, as shown in the Doubles deck. */
export type Pair = {
  id: string;
  kind: 'matched' | 'couple'; // matched on the app, or a real couple
  names: [string, string];
  ages: [number, number];
  levels: [PadelLevel, PadelLevel];
  gradients: [[string, string], [string, string]];
  photos?: [string, string];
  location: LocationId;
  distanceMi: number;
  club: string;
  availability: string;
  note: string;
  verified: boolean;
  likesYou: boolean; // demo only
};

/** One of MY pairs: me plus a match who switched on doubles, or my partner. */
export type MyPair = { key: string; kind: 'matched' | 'couple'; partnerName: string; partnerGradient?: [string, string]; partnerPhoto?: string };

export type DoublesMatch = { id: string; pairId: string; myPairKey: string; createdAt: number; unread: boolean };

export type ReferralStats = { code: string; qualified: number; pending: number; boostUntil: number | null; founding: boolean };

export type Filters = {
  maxDistanceMi: number;
  minAge: number;
  maxAge: number;
  levels: PadelLevel[];
  sameDatesOnly: boolean;
};

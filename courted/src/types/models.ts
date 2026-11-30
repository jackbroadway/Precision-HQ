// App level shapes for the things users see. These describe what ANOTHER
// user is allowed to see: distance and age only, never exact location,
// date of birth, phone number or email (see CLAUDE.md security rules).

export type PadelLevel = 'beginner' | 'improver' | 'intermediate' | 'advanced';

export type PublicProfile = {
  id: string;
  name: string;
  age: number;
  bio: string;
  level: PadelLevel;
  photos: string[];
  homeClubs: string[];
  distanceKm: number;
  inTownUntil: string | null; // ISO date
  verified: boolean;
};

export type Match = {
  id: string;
  otherUser: Pick<PublicProfile, 'id' | 'name' | 'photos'>;
  lastMessage: string | null;
  createdAt: string;
};

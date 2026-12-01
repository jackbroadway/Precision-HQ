// Hidden skill score (Elo style). In the real app this runs ON THE SERVER
// (a Supabase database function) so nobody can tweak it from their phone.
// It lives here for the demo only, with the exact same rules.

import type { PadelLevel } from '@/types/models';

/** Score bands that map to the visible padel levels. */
export const BANDS: { level: PadelLevel; min: number }[] = [
  { level: 'beginner', min: 0 },
  { level: 'improver', min: 900 },
  { level: 'intermediate', min: 1100 },
  { level: 'advanced', min: 1300 },
];

/** Where a new player starts: the middle of the band they picked. */
export const START_RATING: Record<PadelLevel, number> = {
  beginner: 800,
  improver: 1000,
  intermediate: 1200,
  advanced: 1400,
};

export const PROVISIONAL_GAMES = 10;

export function levelFor(rating: number): PadelLevel {
  let level: PadelLevel = 'beginner';
  for (const b of BANDS) if (rating >= b.min) level = b.level;
  return level;
}

/** Progress (0 to 1) through the current band, for the level bar. */
export function bandProgress(rating: number): number {
  const i = BANDS.findIndex((b) => b.level === levelFor(rating));
  const lo = BANDS[i].min;
  const hi = BANDS[i + 1]?.min ?? lo + 200;
  return Math.max(0, Math.min(1, (rating - lo) / (hi - lo)));
}

/**
 * New rating after a confirmed, non friendly game.
 * Beating a stronger player moves you more; new players (first 10 games) move faster.
 */
export function updateRating(mine: number, theirs: number, won: boolean, gamesPlayed: number): number {
  const expected = 1 / (1 + Math.pow(10, (theirs - mine) / 400));
  const k = gamesPlayed < PROVISIONAL_GAMES ? 64 : 24;
  return Math.round(mine + k * ((won ? 1 : 0) - expected));
}

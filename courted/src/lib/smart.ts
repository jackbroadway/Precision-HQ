// The "smart" bits: why two players fit, and a suggested first game.

import type { Day, DayPart, GameDraft, MyProfile, PadelLevel, Player, Slot } from '@/types/models';

const LEVEL_ORDER: PadelLevel[] = ['beginner', 'improver', 'intermediate', 'advanced'];
const DAYS: Day[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const PART_TIME: Record<DayPart, string> = { Morning: '8am', Afternoon: '3pm', Evening: '6pm' };
const DAY_NAMES: Record<Day, string> = {
  Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday',
};

const DAY_MS = 86400000;

export type Reason = { icon: 'level' | 'club' | 'time' | 'town'; text: string };

/** Days left until an ISO date (null means they live here). */
export function daysLeft(iso: string | null): number | null {
  if (!iso) return null;
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / DAY_MS));
}

export function inTownLabel(iso: string | null): string {
  const d = daysLeft(iso);
  if (d === null) return 'Lives here';
  if (d <= 1) return 'Leaving tomorrow';
  if (d < 14) return `Here ${d} more days`;
  if (d < 60) return `Here ${Math.round(d / 7)} more weeks`;
  return `Here ${Math.round(d / 30)} more months`;
}

/** How many days both people are in town at the same time (null = open ended). */
export function overlapDays(me: MyProfile, p: Player): number | null {
  const a = daysLeft(me.inTownUntil);
  const b = daysLeft(p.inTownUntil);
  if (a === null && b === null) return null;
  if (a === null) return b;
  if (b === null) return a;
  return Math.min(a, b);
}

export function sharedSlots(me: MyProfile, p: Player): Slot[] {
  return p.availability.filter((s) => me.availability.includes(s));
}

export function compatibility(me: MyProfile, p: Player): { score: number; reasons: Reason[] } {
  const reasons: Reason[] = [];
  let score = 50;

  if (me.level) {
    const gap = Math.abs(LEVEL_ORDER.indexOf(me.level) - LEVEL_ORDER.indexOf(p.level));
    if (gap === 0) { reasons.push({ icon: 'level', text: 'Same level as you' }); score += 20; }
    else if (gap === 1) { reasons.push({ icon: 'level', text: 'Close to your level' }); score += 10; }
    else score -= 10;
  }

  const clubs = p.homeClubs.filter((c) => me.homeClubs.includes(c));
  if (clubs.length === 1) { reasons.push({ icon: 'club', text: `Also plays at ${clubs[0]}` }); score += 10; }
  if (clubs.length > 1) { reasons.push({ icon: 'club', text: `${clubs.length} clubs in common` }); score += 15; }

  const slots = sharedSlots(me, p);
  if (slots.length > 0) {
    const [day, part] = slots[0].split(' ') as [Day, DayPart];
    reasons.push({ icon: 'time', text: `Both free ${DAY_NAMES[day]} ${part.toLowerCase()}s` });
    score += Math.min(15, slots.length * 5);
  }

  const overlap = overlapDays(me, p);
  if (overlap === null) reasons.push({ icon: 'town', text: 'You both live here' });
  else if (overlap >= 7) reasons.push({ icon: 'town', text: `In town together ${Math.round(overlap / 7)} weeks` });
  else if (overlap > 0) reasons.push({ icon: 'town', text: `Overlap ${overlap} days, play soon` });

  return { score: Math.max(0, Math.min(99, score)), reasons };
}

function nextDateFor(day: Day): Date {
  const today = new Date();
  const target = DAYS.indexOf(day);
  let diff = (target - today.getDay() + 7) % 7;
  if (diff === 0) diff = 7;
  return new Date(today.getTime() + diff * DAY_MS);
}

/** A sensible first game: shared club, shared free slot, soonest date. */
export function suggestGame(me: MyProfile, p: Player): GameDraft {
  const club = p.homeClubs.find((c) => me.homeClubs.includes(c)) ?? p.homeClubs[0];
  const slot = sharedSlots(me, p)[0] ?? p.availability[0] ?? ('Sat Morning' as Slot);
  const [day, part] = slot.split(' ') as [Day, DayPart];
  return {
    club,
    date: nextDateFor(day).toISOString().slice(0, 10),
    time: PART_TIME[part],
    mode: 'solo',
    friendly: false,
  };
}

export function formatDay(iso: string): string {
  const d = new Date(iso + 'T12:00:00');
  const diff = Math.round((d.getTime() - Date.now()) / DAY_MS);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function nextDays(n: number): string[] {
  return Array.from({ length: n }, (_, i) => new Date(Date.now() + (i + 1) * DAY_MS).toISOString().slice(0, 10));
}

export function ageFromDob(d: number, m: number, y: number): number | null {
  const dob = new Date(y, m - 1, d);
  if (dob.getFullYear() !== y || dob.getMonth() !== m - 1 || dob.getDate() !== d) return null;
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() < m - 1 || (now.getMonth() === m - 1 && now.getDate() < d)) age--;
  return age;
}

export function timeAgo(ts: number): string {
  const mins = Math.round((Date.now() - ts) / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h}h`;
  return `${Math.round(h / 24)}d`;
}

/** "6pm" + ISO date -> start time in ms (local time). */
export function startAtFor(date: string, time: string): number {
  const m = time.match(/^(\d{1,2})(am|pm)$/);
  let h = m ? Number(m[1]) % 12 : 12;
  if (m && m[2] === 'pm') h += 12;
  const d = new Date(date + 'T00:00:00');
  d.setHours(h, 0, 0, 0);
  return d.getTime();
}

export const HOUR = 3600000;
export const RESULT_DELAY = 2 * HOUR; // ask "How did it go?" 2 hours after start
export const AUTO_CONFIRM = 48 * HOUR; // unanswered results confirm themselves
export const CONFIRM_REMINDER = 24 * HOUR; // nudge the other player first

export function hoursLeft(fromTs: number, windowMs: number): number {
  return Math.max(0, Math.ceil((fromTs + windowMs - Date.now()) / HOUR));
}

/** Whole hours from now until a time (0 if it has passed or is not set). */
export function hoursUntil(ts: number | null): number {
  if (!ts) return 0;
  return Math.max(0, Math.ceil((ts - Date.now()) / HOUR));
}

// In memory app state for the demo. Later this is replaced by Supabase
// (profiles, swipes, matches, messages, games) protected by row level security,
// and ratings are updated by a server function, never by the phone.

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';

import { PAIRS, PLAYERS, playerById } from '@/lib/mock-data';
import { levelFor, START_RATING, updateRating } from '@/lib/rating';
import { AUTO_CONFIRM, compatibility, HOUR, overlapDays, suggestGame } from '@/lib/smart';
import type {
  DoublesMatch, Filters, GameDraft, GameProposal, Match, Message, MyPair, MyProfile, PadelLevel, Pair, Player, ReferralStats,
} from '@/types/models';

const DEFAULT_ME: MyProfile = {
  name: 'You',
  gender: null,
  meet: 'everyone',
  level: 'intermediate',
  location: 'samui',
  homeClubs: ['Samui Padel Club'],
  availability: ['Tue Evening', 'Thu Evening', 'Sat Morning'],
  inTownUntil: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  nextStop: 'Canggu',
  bio: '',
  photos: [],
  instagram: '',
  verified: false,
  idVerified: false,
  relationship: 'single',
};

export const DEFAULT_FILTERS: Filters = { maxDistanceMi: 10, minAge: 18, maxAge: 45, levels: [], sameDatesOnly: false };

type State = {
  me: MyProfile;
  rating: number; // hidden, server side in the real app
  gamesPlayed: number;
  levelUp: PadelLevel | null; // set when a result moves me into a new band
  onboarded: boolean;
  swiped: Record<string, 'like' | 'pass'>;
  lastSwipe: { playerId: string; matchId?: string } | null;
  matches: Match[];
  messages: Record<string, Message[]>;
  blocked: string[];
  filters: Filters;
  partner: { status: 'invited' | 'linked'; name?: string } | null; // real couple partner
  pairSwiped: Record<string, 'like' | 'pass'>;
  activePairKey: string | null;
  doublesMatches: DoublesMatch[];
  referral: ReferralStats;
};

const uid = () => Math.random().toString(36).slice(2, 10);
const minsAgo = (m: number) => Date.now() - m * 60000;

const lucasGame = suggestGame(DEFAULT_ME, playerById('p2')!);
const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

const initial: State = {
  me: DEFAULT_ME,
  rating: START_RATING.intermediate,
  gamesPlayed: 0,
  levelUp: null,
  onboarded: false,
  swiped: { p2: 'like', p5: 'like', p9: 'like' },
  lastSwipe: null,
  matches: [
    { id: 'm3', playerId: 'p9', createdAt: minsAgo(60 * 72), unread: true, couplesOpen: false },
    { id: 'm1', playerId: 'p2', createdAt: minsAgo(60 * 26), unread: true, couplesOpen: false },
    { id: 'm2', playerId: 'p5', createdAt: minsAgo(40), unread: true, couplesOpen: false },
  ],
  messages: {
    m1: [
      { id: uid(), from: 'them', at: minsAgo(60 * 25), kind: 'text', text: 'Hey! Saw you play at Samui Padel Club 👀' },
      { id: uid(), from: 'me', at: minsAgo(60 * 24), kind: 'text', text: 'Haha guilty. You coach there right?' },
      { id: uid(), from: 'them', at: minsAgo(30), kind: 'text', text: 'I do. Fancy a game this week?' },
      { id: uid(), from: 'them', at: minsAgo(29), kind: 'game', game: { ...lucasGame, mode: 'doubles', status: 'pending' } },
    ],
    m2: [],
    m3: [
      { id: uid(), from: 'them', at: minsAgo(60 * 70), kind: 'text', text: 'Ciao! Up for a game?' },
      {
        id: uid(), from: 'me', at: minsAgo(60 * 69), kind: 'game',
        game: {
          club: 'Samui Padel Club', date: yesterday, time: '6pm', mode: 'solo', friendly: false, status: 'booked',
          bookedBy: 'me', startAt: Date.now() - 20 * HOUR,
          result: { claimedBy: 'them', outcome: 'won', claimedAt: Date.now() - 3 * HOUR, state: 'awaiting' },
        },
      },
      { id: uid(), from: 'them', at: minsAgo(170), kind: 'text', text: 'That was SO fun. Rematch? 😄' },
    ],
  },
  blocked: [],
  filters: DEFAULT_FILTERS,
  partner: null,
  pairSwiped: {},
  activePairKey: null,
  doublesMatches: [],
  // Demo numbers; real ones come from my_referral_stats() on the server.
  referral: { code: 'K7P2QX', qualified: 1, pending: 2, boostUntil: null, founding: false },
};

type Action =
  | { type: 'swipe'; playerId: string; dir: 'like' | 'pass'; matchId?: string }
  | { type: 'undo' }
  | { type: 'send'; matchId: string; message: Message }
  | { type: 'updateGame'; matchId: string; messageId: string; patch: Partial<GameProposal> }
  | { type: 'claim'; matchId: string; messageId: string; by: 'me' | 'them'; outcome: 'won' | 'lost' }
  | { type: 'resolve'; matchId: string; messageId: string; agree: boolean }
  | { type: 'autoConfirm' }
  | { type: 'read'; matchId: string }
  | { type: 'unmatch'; matchId: string; block: boolean }
  | { type: 'updateMe'; patch: Partial<MyProfile>; onboarded?: boolean }
  | { type: 'filters'; filters: Filters }
  | { type: 'resetDeck' }
  | { type: 'couplesOpen'; matchId: string; open: boolean }
  | { type: 'pairSwipe'; pairId: string; dir: 'like' | 'pass'; doublesMatchId?: string; myPairKey: string }
  | { type: 'activePair'; key: string }
  | { type: 'partner'; partner: State['partner'] }
  | { type: 'readDoubles'; id: string }
  | { type: 'referralJoined' }
  | { type: 'dismissLevelUp' }
  | { type: 'reset' };

function mapGame(s: State, matchId: string, messageId: string, fn: (g: GameProposal) => GameProposal): Record<string, Message[]> {
  return {
    ...s.messages,
    [matchId]: (s.messages[matchId] ?? []).map((m) => (m.id === messageId && m.kind === 'game' ? { ...m, game: fn(m.game) } : m)),
  };
}

/** Apply a confirmed or disputed result: the only place ratings change. */
function resolve(s: State, matchId: string, messageId: string, agree: boolean): State {
  const match = s.matches.find((m) => m.id === matchId);
  const player = match && playerById(match.playerId);
  const msg = (s.messages[matchId] ?? []).find((m) => m.id === messageId);
  if (!player || !msg || msg.kind !== 'game' || !msg.game.result || msg.game.result.state !== 'awaiting') return s;
  const r = msg.game.result;

  if (!agree) {
    return { ...s, messages: mapGame(s, matchId, messageId, (g) => ({ ...g, result: { ...r, state: 'disputed' } })) };
  }
  if (msg.game.friendly) {
    return { ...s, messages: mapGame(s, matchId, messageId, (g) => ({ ...g, result: { ...r, state: 'confirmed', ratingChange: 0 } })) };
  }

  const iWon = r.claimedBy === 'me' ? r.outcome === 'won' : r.outcome === 'lost';
  const rating = updateRating(s.rating, player.rating, iWon, s.gamesPlayed);
  const before = levelFor(s.rating);
  const after = levelFor(rating);
  const order: PadelLevel[] = ['beginner', 'improver', 'intermediate', 'advanced'];
  return {
    ...s,
    rating,
    gamesPlayed: s.gamesPlayed + 1,
    me: { ...s.me, level: after },
    levelUp: order.indexOf(after) > order.indexOf(before) ? after : s.levelUp,
    messages: mapGame(s, matchId, messageId, (g) => ({
      ...g,
      result: { ...r, state: 'confirmed', ratingChange: rating - s.rating },
    })),
  };
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'swipe': {
      const swiped = { ...s.swiped, [a.playerId]: a.dir };
      const lastSwipe = { playerId: a.playerId, matchId: a.matchId };
      if (!a.matchId) return { ...s, swiped, lastSwipe };
      return {
        ...s,
        swiped,
        lastSwipe,
        matches: [{ id: a.matchId, playerId: a.playerId, createdAt: Date.now(), unread: true, couplesOpen: false }, ...s.matches],
        messages: { ...s.messages, [a.matchId]: [] },
      };
    }
    case 'undo': {
      if (!s.lastSwipe) return s;
      const { playerId, matchId } = s.lastSwipe;
      const swiped = { ...s.swiped };
      delete swiped[playerId];
      const messages = { ...s.messages };
      if (matchId) delete messages[matchId];
      return { ...s, swiped, messages, matches: s.matches.filter((m) => m.id !== matchId), lastSwipe: null };
    }
    case 'send':
      return {
        ...s,
        messages: { ...s.messages, [a.matchId]: [...(s.messages[a.matchId] ?? []), a.message] },
        matches: s.matches.map((m) => (m.id === a.matchId && a.message.from === 'them' ? { ...m, unread: true } : m)),
      };
    case 'updateGame':
      return { ...s, messages: mapGame(s, a.matchId, a.messageId, (g) => ({ ...g, ...a.patch })) };
    case 'claim':
      return {
        ...s,
        messages: mapGame(s, a.matchId, a.messageId, (g) => ({
          ...g,
          result: { claimedBy: a.by, outcome: a.outcome, claimedAt: Date.now(), state: 'awaiting' },
        })),
      };
    case 'resolve':
      return resolve(s, a.matchId, a.messageId, a.agree);
    case 'autoConfirm': {
      // No answer within 48 hours: the claimed result stands.
      let next = s;
      for (const [matchId, msgs] of Object.entries(s.messages)) {
        for (const m of msgs) {
          if (m.kind === 'game' && m.game.result?.state === 'awaiting' && Date.now() - m.game.result.claimedAt > AUTO_CONFIRM) {
            next = resolve(next, matchId, m.id, true);
          }
        }
      }
      return next;
    }
    case 'read':
      return { ...s, matches: s.matches.map((m) => (m.id === a.matchId ? { ...m, unread: false } : m)) };
    case 'unmatch': {
      const match = s.matches.find((m) => m.id === a.matchId);
      return {
        ...s,
        matches: s.matches.filter((m) => m.id !== a.matchId),
        blocked: a.block && match ? [...s.blocked, match.playerId] : s.blocked,
        lastSwipe: s.lastSwipe?.matchId === a.matchId ? null : s.lastSwipe,
      };
    }
    case 'updateMe': {
      const me = { ...s.me, ...a.patch };
      // A brand new player starts in the middle of the band they picked.
      const rating = s.gamesPlayed === 0 && a.patch.level ? START_RATING[a.patch.level] : s.rating;
      return { ...s, me, rating, onboarded: a.onboarded ?? s.onboarded };
    }
    case 'filters':
      return { ...s, filters: a.filters };
    case 'resetDeck': {
      const matched = new Set(s.matches.map((m) => m.playerId));
      const swiped = Object.fromEntries(Object.entries(s.swiped).filter(([id]) => matched.has(id)));
      return { ...s, swiped, lastSwipe: null };
    }
    case 'couplesOpen':
      return { ...s, matches: s.matches.map((m) => (m.id === a.matchId ? { ...m, couplesOpen: a.open } : m)) };
    case 'pairSwipe': {
      const pairSwiped = { ...s.pairSwiped, [a.pairId]: a.dir };
      if (!a.doublesMatchId) return { ...s, pairSwiped };
      return {
        ...s,
        pairSwiped,
        doublesMatches: [{ id: a.doublesMatchId, pairId: a.pairId, myPairKey: a.myPairKey, createdAt: Date.now(), unread: true }, ...s.doublesMatches],
        messages: { ...s.messages, [a.doublesMatchId]: [] },
      };
    }
    case 'activePair':
      return { ...s, activePairKey: a.key };
    case 'partner':
      return {
        ...s,
        partner: a.partner,
        me: a.partner?.status === 'linked' ? { ...s.me, relationship: 'couple' } : s.me,
      };
    case 'readDoubles':
      return { ...s, doublesMatches: s.doublesMatches.map((d) => (d.id === a.id ? { ...d, unread: false } : d)) };
    case 'referralJoined': {
      // Demo: a friend finished their profile and passed the selfie check.
      const qualified = s.referral.qualified + 1;
      return {
        ...s,
        referral: {
          ...s.referral,
          qualified,
          pending: Math.max(0, s.referral.pending - 1),
          boostUntil: Math.max(s.referral.boostUntil ?? Date.now(), Date.now()) + 24 * 3600000,
          founding: s.referral.founding || qualified >= 3,
        },
      };
    }
    case 'dismissLevelUp':
      return { ...s, levelUp: null };
    case 'reset':
      return initial;
  }
}

type Ctx = {
  state: State;
  deck: Player[];
  swipe: (player: Player, dir: 'like' | 'pass') => string | null;
  undo: () => void;
  sendText: (matchId: string, text: string, from?: 'me' | 'them') => void;
  sendSystem: (matchId: string, text: string) => void;
  proposeGame: (matchId: string, game: GameDraft, from?: 'me' | 'them') => string;
  updateGame: (matchId: string, messageId: string, patch: Partial<GameProposal>) => void;
  claimResult: (matchId: string, messageId: string, by: 'me' | 'them', outcome: 'won' | 'lost') => void;
  resolveResult: (matchId: string, messageId: string, agree: boolean) => void;
  markRead: (matchId: string) => void;
  unmatch: (matchId: string, block: boolean) => void;
  updateMe: (patch: Partial<MyProfile>, onboarded?: boolean) => void;
  setFilters: (f: Filters) => void;
  resetDeck: () => void;
  setCouplesOpen: (matchId: string, open: boolean) => void;
  myPairs: MyPair[];
  activePair: MyPair | null;
  pairDeck: Pair[];
  /** Returns the doubles match id if both pairs liked each other. */
  pairSwipe: (pair: Pair, dir: 'like' | 'pass') => string | null;
  setActivePair: (key: string) => void;
  setPartner: (p: State['partner']) => void;
  markDoublesRead: (id: string) => void;
  simulateReferral: () => void;
  dismissLevelUp: () => void;
  /** Wipe everything on this phone (sign out / account deleted). */
  resetAll: () => void;
};

const AppContext = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);

  // Check once a minute for results nobody answered within 48 hours.
  useEffect(() => {
    const t = setInterval(() => dispatch({ type: 'autoConfirm' }), 60000);
    return () => clearInterval(t);
  }, []);

  const deck = useMemo(() => {
    const { me, swiped, blocked, filters } = state;
    return PLAYERS.filter((p) => {
      if (me.relationship === 'couple') return false; // couples only play doubles
      if (swiped[p.id] || blocked.includes(p.id)) return false;
      // Never show other islands: Samui users only see Samui, Canggu only Canggu.
      if (p.location !== me.location) return false;
      if (p.distanceMi > filters.maxDistanceMi) return false;
      if (p.age < filters.minAge || p.age > filters.maxAge) return false;
      if (me.meet === 'men' && p.gender !== 'man') return false;
      if (me.meet === 'women' && p.gender !== 'woman') return false;
      if (filters.levels.length && !filters.levels.includes(p.level)) return false;
      if (filters.sameDatesOnly) {
        const o = overlapDays(me, p);
        if (o !== null && o < 3) return false;
      }
      return true;
    }).sort((a, b) => compatibility(me, b).score - compatibility(me, a).score);
  }, [state]);

  const swipe = useCallback((player: Player, dir: 'like' | 'pass') => {
    const matchId = dir === 'like' && player.likesYou ? `m_${uid()}` : undefined;
    dispatch({ type: 'swipe', playerId: player.id, dir, matchId });
    return matchId ?? null;
  }, []);

  const sendText = useCallback((matchId: string, text: string, from: 'me' | 'them' = 'me') => {
    dispatch({ type: 'send', matchId, message: { id: uid(), from, at: Date.now(), kind: 'text', text } });
  }, []);

  const sendSystem = useCallback((matchId: string, text: string) => {
    dispatch({ type: 'send', matchId, message: { id: uid(), from: 'system', at: Date.now(), kind: 'system', text } });
  }, []);

  const proposeGame = useCallback((matchId: string, game: GameDraft, from: 'me' | 'them' = 'me') => {
    const id = uid();
    dispatch({ type: 'send', matchId, message: { id, from, at: Date.now(), kind: 'game', game: { ...game, status: 'pending' } } });
    return id;
  }, []);

  // My pairs: matches where we both switched on doubles, plus a linked partner.
  const myPairs = useMemo<MyPair[]>(() => {
    const list: MyPair[] = [];
    if (state.partner?.status === 'linked') list.push({ key: 'partner', kind: 'couple', partnerName: state.partner.name ?? 'Partner' });
    for (const m of state.matches) {
      const p = playerById(m.playerId);
      if (m.couplesOpen && p) list.push({ key: m.id, kind: 'matched', partnerName: p.name, partnerGradient: p.gradient, partnerPhoto: p.photos[0] });
    }
    return list;
  }, [state.partner, state.matches]);
  const activePair = myPairs.find((p) => p.key === state.activePairKey) ?? myPairs[0] ?? null;

  const pairDeck = useMemo(
    () => PAIRS.filter((p) => p.location === state.me.location && !state.pairSwiped[p.id] && p.distanceMi <= state.filters.maxDistanceMi),
    [state.me.location, state.pairSwiped, state.filters.maxDistanceMi]
  );

  const pairSwipe = useCallback((pair: Pair, dir: 'like' | 'pass') => {
    if (!activePair) return null;
    const id = dir === 'like' && pair.likesYou ? `d_${uid()}` : undefined;
    dispatch({ type: 'pairSwipe', pairId: pair.id, dir, doublesMatchId: id, myPairKey: activePair.key });
    return id ?? null;
  }, [activePair]);

  const updateMe = useCallback((patch: Partial<MyProfile>, onboarded?: boolean) => {
    dispatch({ type: 'updateMe', patch, onboarded });
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      state,
      deck,
      swipe,
      undo: () => dispatch({ type: 'undo' }),
      sendText,
      sendSystem,
      proposeGame,
      updateGame: (matchId, messageId, patch) => dispatch({ type: 'updateGame', matchId, messageId, patch }),
      claimResult: (matchId, messageId, by, outcome) => dispatch({ type: 'claim', matchId, messageId, by, outcome }),
      resolveResult: (matchId, messageId, agree) => dispatch({ type: 'resolve', matchId, messageId, agree }),
      markRead: (matchId) => dispatch({ type: 'read', matchId }),
      unmatch: (matchId, block) => dispatch({ type: 'unmatch', matchId, block }),
      updateMe,
      setFilters: (filters) => dispatch({ type: 'filters', filters }),
      resetDeck: () => dispatch({ type: 'resetDeck' }),
      setCouplesOpen: (matchId, open) => dispatch({ type: 'couplesOpen', matchId, open }),
      myPairs,
      activePair,
      pairDeck,
      pairSwipe,
      setActivePair: (key) => dispatch({ type: 'activePair', key }),
      setPartner: (partner) => dispatch({ type: 'partner', partner }),
      markDoublesRead: (id) => dispatch({ type: 'readDoubles', id }),
      simulateReferral: () => dispatch({ type: 'referralJoined' }),
      dismissLevelUp: () => dispatch({ type: 'dismissLevelUp' }),
      resetAll: () => dispatch({ type: 'reset' }),
    }),
    [state, deck, swipe, sendText, sendSystem, proposeGame, updateMe, myPairs, activePair, pairDeck, pairSwipe]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

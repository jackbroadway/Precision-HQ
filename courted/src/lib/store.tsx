// In memory app state for the demo. Later this is replaced by Supabase
// queries (profiles, swipes, matches, messages) protected by row level security.

import { createContext, useCallback, useContext, useMemo, useReducer, type ReactNode } from 'react';

import { PLAYERS, playerById } from '@/lib/mock-data';
import { compatibility, overlapDays, suggestGame } from '@/lib/smart';
import type { Filters, GameProposal, GameStatus, Match, Message, MyProfile, Player } from '@/types/models';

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
};

type State = {
  me: MyProfile;
  onboarded: boolean;
  swiped: Record<string, 'like' | 'pass'>;
  matches: Match[];
  messages: Record<string, Message[]>;
  blocked: string[];
  filters: Filters;
};

const uid = () => Math.random().toString(36).slice(2, 10);
const minsAgo = (m: number) => Date.now() - m * 60000;

const lucasGame = suggestGame(DEFAULT_ME, playerById('p2')!);

const initial: State = {
  me: DEFAULT_ME,
  onboarded: false,
  swiped: { p2: 'like', p5: 'like' },
  matches: [
    { id: 'm1', playerId: 'p2', createdAt: minsAgo(60 * 26), unread: true },
    { id: 'm2', playerId: 'p5', createdAt: minsAgo(40), unread: true },
  ],
  messages: {
    m1: [
      { id: uid(), from: 'them', at: minsAgo(60 * 25), kind: 'text', text: 'Hey! Saw you play at Samui Padel Club 👀' },
      { id: uid(), from: 'me', at: minsAgo(60 * 24), kind: 'text', text: 'Haha guilty. You coach there right?' },
      { id: uid(), from: 'them', at: minsAgo(30), kind: 'text', text: 'I do. Fancy a game this week?' },
      { id: uid(), from: 'them', at: minsAgo(29), kind: 'game', game: { ...lucasGame, mode: 'doubles', status: 'pending' } },
    ],
    m2: [],
  },
  blocked: [],
  filters: { maxDistanceKm: 25, levels: [], sameDatesOnly: false },
};

type Action =
  | { type: 'swipe'; playerId: string; dir: 'like' | 'pass'; matchId?: string }
  | { type: 'send'; matchId: string; message: Message }
  | { type: 'gameStatus'; matchId: string; messageId: string; status: GameStatus }
  | { type: 'read'; matchId: string }
  | { type: 'unmatch'; matchId: string; block: boolean }
  | { type: 'updateMe'; patch: Partial<MyProfile>; onboarded?: boolean }
  | { type: 'filters'; filters: Filters }
  | { type: 'resetDeck' };

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'swipe': {
      const swiped = { ...s.swiped, [a.playerId]: a.dir };
      if (!a.matchId) return { ...s, swiped };
      return {
        ...s,
        swiped,
        matches: [{ id: a.matchId, playerId: a.playerId, createdAt: Date.now(), unread: true }, ...s.matches],
        messages: { ...s.messages, [a.matchId]: [] },
      };
    }
    case 'send':
      return {
        ...s,
        messages: { ...s.messages, [a.matchId]: [...(s.messages[a.matchId] ?? []), a.message] },
        matches: s.matches.map((m) => (m.id === a.matchId && a.message.from === 'them' ? { ...m, unread: true } : m)),
      };
    case 'gameStatus':
      return {
        ...s,
        messages: {
          ...s.messages,
          [a.matchId]: (s.messages[a.matchId] ?? []).map((m) =>
            m.id === a.messageId && m.kind === 'game' ? { ...m, game: { ...m.game, status: a.status } } : m
          ),
        },
      };
    case 'read':
      return { ...s, matches: s.matches.map((m) => (m.id === a.matchId ? { ...m, unread: false } : m)) };
    case 'unmatch': {
      const match = s.matches.find((m) => m.id === a.matchId);
      return {
        ...s,
        matches: s.matches.filter((m) => m.id !== a.matchId),
        blocked: a.block && match ? [...s.blocked, match.playerId] : s.blocked,
      };
    }
    case 'updateMe':
      return { ...s, me: { ...s.me, ...a.patch }, onboarded: a.onboarded ?? s.onboarded };
    case 'filters':
      return { ...s, filters: a.filters };
    case 'resetDeck': {
      const matched = new Set(s.matches.map((m) => m.playerId));
      const swiped = Object.fromEntries(Object.entries(s.swiped).filter(([id]) => matched.has(id)));
      return { ...s, swiped };
    }
  }
}

type Ctx = {
  state: State;
  deck: Player[];
  /** Returns the new match id if the swipe created a match. */
  swipe: (player: Player, dir: 'like' | 'pass') => string | null;
  sendText: (matchId: string, text: string, from?: 'me' | 'them') => void;
  proposeGame: (matchId: string, game: Omit<GameProposal, 'status'>, from?: 'me' | 'them') => string;
  setGameStatus: (matchId: string, messageId: string, status: GameStatus) => void;
  markRead: (matchId: string) => void;
  unmatch: (matchId: string, block: boolean) => void;
  updateMe: (patch: Partial<MyProfile>, onboarded?: boolean) => void;
  setFilters: (f: Filters) => void;
  resetDeck: () => void;
};

const AppContext = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);

  const deck = useMemo(() => {
    const { me, swiped, blocked, filters } = state;
    return PLAYERS.filter((p) => {
      if (swiped[p.id] || blocked.includes(p.id)) return false;
      if (p.location !== me.location) return false;
      if (me.meet === 'men' && p.gender !== 'man') return false;
      if (me.meet === 'women' && p.gender !== 'woman') return false;
      if (p.distanceKm > filters.maxDistanceKm) return false;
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

  const proposeGame = useCallback((matchId: string, game: Omit<GameProposal, 'status'>, from: 'me' | 'them' = 'me') => {
    const id = uid();
    dispatch({ type: 'send', matchId, message: { id, from, at: Date.now(), kind: 'game', game: { ...game, status: 'pending' } } });
    return id;
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      state,
      deck,
      swipe,
      sendText,
      proposeGame,
      setGameStatus: (matchId, messageId, status) => dispatch({ type: 'gameStatus', matchId, messageId, status }),
      markRead: (matchId) => dispatch({ type: 'read', matchId }),
      unmatch: (matchId, block) => dispatch({ type: 'unmatch', matchId, block }),
      updateMe: (patch, onboarded) => dispatch({ type: 'updateMe', patch, onboarded }),
      setFilters: (filters) => dispatch({ type: 'filters', filters }),
      resetDeck: () => dispatch({ type: 'resetDeck' }),
    }),
    [state, deck, swipe, sendText, proposeGame]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

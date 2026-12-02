import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Icon } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { FilterSheet } from '@/components/swipe/filter-sheet';
import { DoublesMatchModal } from '@/components/swipe/doubles-match-modal';
import { MatchModal } from '@/components/swipe/match-modal';
import { PairCard } from '@/components/swipe/pair-card';
import { PhotoViewer } from '@/components/swipe/photo-viewer';
import { LinearGradient } from 'expo-linear-gradient';
import { PlayerCard } from '@/components/swipe/player-card';
import { SwipeCard, type SwipeDir, type SwipeHandle } from '@/components/swipe/swipe-card';
import { select, success, thud } from '@/lib/haptics';
import { BOTTOM_INSET } from '@/lib/layout';
import { LOCATIONS } from '@/lib/mock-data';
import { hoursUntil, suggestGame } from '@/lib/smart';
import { DEFAULT_FILTERS, useApp } from '@/lib/store';
import { colors, radius, spacing, type } from '@/lib/theme';
import type { Pair, Player } from '@/types/models';

export default function SwipeScreen() {
  const {
    state, deck, swipe, undo, proposeGame, setFilters, resetDeck,
    myPairs, activePair, pairDeck, pairSwipe, setActivePair,
  } = useApp();
  const cardRef = useRef<SwipeHandle>(null);
  const isCouple = state.me.relationship === 'couple';
  const [mode, setMode] = useState<'singles' | 'doubles'>(isCouple ? 'doubles' : 'singles');
  const [match, setMatch] = useState<{ player: Player; matchId: string } | null>(null);
  const [doublesMatch, setDoublesMatch] = useState<{ pair: Pair; id: string } | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const boostHours = hoursUntil(state.referral.boostUntil);

  const top = deck[0];
  const next = deck[1];
  const f = state.filters;
  const filtersOn = f.levels.length > 0 || f.sameDatesOnly || f.maxDistanceMi !== DEFAULT_FILTERS.maxDistanceMi
    || f.minAge !== DEFAULT_FILTERS.minAge || f.maxAge !== DEFAULT_FILTERS.maxAge;

  const onSwiped = (player: Player, dir: SwipeDir) => {
    const matchId = swipe(player, dir);
    if (matchId) { success(); setMatch({ player, matchId }); } else thud();
  };

  const openChat = (withGame: boolean) => {
    if (!match) return;
    if (withGame) proposeGame(match.matchId, suggestGame(state.me, match.player));
    const id = match.matchId;
    setMatch(null);
    router.push({ pathname: '/chat/[matchId]', params: { matchId: id } });
  };

  const onPairSwiped = (pair: Pair, dir: SwipeDir) => {
    const id = pairSwipe(pair, dir);
    if (id) { success(); setDoublesMatch({ pair, id }); } else thud();
  };

  const showSingles = mode === 'singles' && !isCouple;
  const topPair = pairDeck[0];
  const nextPair = pairDeck[1];

  // Full screen photos for whichever card is on top.
  const viewing = showSingles ? top : mode === 'doubles' && activePair ? topPair : undefined;
  const viewerPhotos = !viewing ? [] : 'gender' in viewing ? viewing.photos : [...(viewing.photos ?? [])];
  const viewerGradient = (i: number): [string, string] =>
    !viewing ? [colors.surface, colors.bg] : 'gender' in viewing ? viewing.gradient : viewing.gradients[i] ?? viewing.gradients[0];
  const viewerName = (i: number) => (!viewing ? '' : 'gender' in viewing ? viewing.name : viewing.names[i] ?? viewing.names[0]);
  const decideFromViewer = (dir: SwipeDir) => {
    setViewerOpen(false);
    setTimeout(() => cardRef.current?.swipe(dir), 250); // let the viewer close, then fly the card out
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.kicker}>Discover</Text>
          <View style={styles.locRow}>
            <Icon name="pin" size={16} color={colors.accent} />
            <Text style={styles.loc}>{LOCATIONS[state.me.location].name}</Text>
          </View>
        </View>
        <View style={styles.headRight}>
          {boostHours > 0 ? <Chip tone="accent" icon="bolt" label={`Boost ${boostHours}h`} /> : null}
          <View>
            <IconButton icon="filter" label="Filters" onPress={() => setFiltersOpen(true)} />
            {filtersOn ? <View style={styles.filterDot} /> : null}
          </View>
        </View>
      </View>

      <View style={styles.segment}>
        {(['singles', 'doubles'] as const).map((m) => (
          <Pressable key={m} accessibilityRole="tab" accessibilityState={{ selected: mode === m }}
            onPress={() => { select(); setMode(m); }} style={[styles.segBtn, mode === m && styles.segOn]}>
            <Icon name={m === 'singles' ? 'heart' : 'people'} size={15} color={mode === m ? colors.onAccent : colors.textMuted} />
            <Text style={[styles.segText, mode === m && styles.segTextOn]}>{m === 'singles' ? 'Singles' : 'Doubles'}</Text>
          </Pressable>
        ))}
      </View>

      {mode === 'doubles' && myPairs.length > 1 ? (
        <View style={styles.pairPicker}>
          <Text style={styles.pairLabel}>Playing as</Text>
          {myPairs.map((p) => (
            <Chip key={p.key} label={`You + ${p.partnerName}`} selected={activePair?.key === p.key} onPress={() => setActivePair(p.key)} />
          ))}
        </View>
      ) : null}

      {mode === 'singles' && isCouple ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}><Icon name="people" size={36} color={colors.accent} /></View>
          <Text style={styles.emptyTitle}>{"You're here with your partner"}</Text>
          <Text style={styles.emptySub}>Couples play doubles only, and stay hidden from singles. Find another pair to take on.</Text>
          <View style={styles.emptyActions}><Button label="Go to Doubles" icon="people" onPress={() => setMode('doubles')} /></View>
        </View>
      ) : null}

      {mode === 'doubles' && !activePair ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}><Icon name="people" size={36} color={colors.accent} /></View>
          <Text style={styles.emptyTitle}>Team up first</Text>
          <Text style={styles.emptySub}>
            Swipe on other pairs for Double Date Doubles. Turn on doubles with one of your matches, or link your partner if you came as a couple.
          </Text>
          <View style={styles.emptyActions}>
            <Button label="Team up with a match" icon="chat" onPress={() => router.push('/matches')} />
            <Button label="Link my partner" variant="secondary" icon="heart" onPress={() => router.push('/partner')} />
          </View>
        </View>
      ) : null}

      {mode === 'doubles' && activePair ? (
        <>
          <View style={styles.deck}>
            {topPair ? (
              <>
                {nextPair ? (
                  <View style={[StyleSheet.absoluteFill, styles.behind]} pointerEvents="none"><PairCard pair={nextPair} /></View>
                ) : null}
                <SwipeCard key={topPair.id} ref={cardRef} onSwiped={(dir) => onPairSwiped(topPair, dir)}>
                  <PairCard pair={topPair} onOpen={() => setViewerOpen(true)} />
                </SwipeCard>
              </>
            ) : (
              <View style={styles.empty}>
                <View style={styles.emptyIcon}><Icon name="people" size={36} color={colors.accent} /></View>
                <Text style={styles.emptyTitle}>No more pairs nearby</Text>
                <Text style={styles.emptySub}>Invite friends to grow the doubles scene on your island. Every friend who joins gets you both a Boost.</Text>
                <View style={styles.emptyActions}><Button label="Invite friends" icon="sparkles" onPress={() => router.push('/invite-friends')} /></View>
              </View>
            )}
          </View>
          {topPair ? (
            <View style={styles.actions}>
              <IconButton icon="close" label="Pass" size={64} color={colors.pass} background={colors.surface} onPress={() => cardRef.current?.swipe('pass')} />
              <Text style={styles.count}>{`You + ${activePair.partnerName}`}</Text>
              <IconButton icon="heart" label="Like" size={64} color={colors.onAccent} background={colors.accent} onPress={() => cardRef.current?.swipe('like')} />
            </View>
          ) : null}
        </>
      ) : null}

      {showSingles ? (
      <>

      <View style={styles.deck}>
        {top ? (
          <>
            {next ? (
              <View style={[StyleSheet.absoluteFill, styles.behind]} pointerEvents="none">
                <PlayerCard player={next} me={state.me} />
              </View>
            ) : null}
            <SwipeCard key={top.id} ref={cardRef} onSwiped={(dir) => onSwiped(top, dir)}>
              <PlayerCard player={top} me={state.me} onOpen={() => setViewerOpen(true)} />
            </SwipeCard>
          </>
        ) : (
          <Animated.View entering={FadeIn} style={styles.empty}>
            <View style={styles.emptyIcon}><Icon name="court" size={36} color={colors.accent} /></View>
            <Text style={styles.emptyTitle}>{"You've seen everyone nearby"}</Text>
            <Text style={styles.emptySub}>
              New players land every day. Try widening your filters, or check back after your next game.
            </Text>
            <View style={styles.emptyActions}>
              <Button label="Adjust filters" variant="secondary" icon="filter" onPress={() => setFiltersOpen(true)} />
              {state.lastSwipe ? <Button label="Undo last swipe" variant="ghost" icon="rewind" onPress={undo} /> : null}
              <Button label="Start over" variant="ghost" icon="undo" onPress={resetDeck} />
            </View>
          </Animated.View>
        )}
      </View>

      {top ? (
        <View style={styles.actions}>
          <IconButton icon="close" label="Pass" size={64} color={colors.pass} background={colors.surface}
            onPress={() => cardRef.current?.swipe('pass')} />
          <View style={styles.middle}>
            <IconButton icon="rewind" label="Undo last swipe" size={48} color={state.lastSwipe ? colors.gold : colors.textFaint}
              background={colors.surface} onPress={() => { if (state.lastSwipe) undo(); }} />
            <Text style={styles.count}>{deck.length} within {f.maxDistanceMi} mi</Text>
          </View>
          <IconButton icon="heart" label="Like" size={64} color={colors.onAccent} background={colors.accent}
            onPress={() => cardRef.current?.swipe('like')} />
        </View>
      ) : null}
      </>
      ) : null}

      <PhotoViewer
        key={viewing?.id ?? 'none'}
        visible={viewerOpen && !!viewing}
        photos={viewerPhotos}
        fallback={(i) => (
          <LinearGradient colors={viewerGradient(i)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.viewerFallback]}>
            <Text style={styles.viewerInitial}>{viewerName(i).charAt(0)}</Text>
          </LinearGradient>
        )}
        onClose={() => setViewerOpen(false)}
        onPass={() => decideFromViewer('pass')}
        onLike={() => decideFromViewer('like')}
      />

      <FilterSheet visible={filtersOpen} value={state.filters} location={state.me.location} onApply={setFilters} onClose={() => setFiltersOpen(false)} />
      <MatchModal player={match?.player ?? null} me={state.me} onMessage={() => openChat(false)} onPropose={() => openChat(true)} onClose={() => setMatch(null)} />
      <DoublesMatchModal
        pair={doublesMatch?.pair ?? null}
        myPair={activePair}
        me={state.me}
        onOpen={() => { const id = doublesMatch?.id; setDoublesMatch(null); if (id) router.push({ pathname: '/doubles/[id]', params: { id } }); }}
        onClose={() => setDoublesMatch(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  kicker: { ...type.label, color: colors.textMuted },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  loc: { ...type.heading, color: colors.text, fontSize: 22 },
  viewerFallback: { alignItems: 'center', justifyContent: 'center' },
  viewerInitial: { fontSize: 200, fontWeight: '900', color: 'rgba(255,255,255,0.2)' },
  headRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  segment: { flexDirection: 'row', marginHorizontal: spacing.xl, marginBottom: spacing.md, padding: 4, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  segBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: radius.pill },
  segOn: { backgroundColor: colors.accent },
  segText: { ...type.bodyStrong, color: colors.textMuted },
  segTextOn: { color: colors.onAccent },
  pairPicker: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm, marginHorizontal: spacing.xl, marginBottom: spacing.md },
  pairLabel: { ...type.small, color: colors.textMuted },
  filterDot: { position: 'absolute', top: 2, right: 2, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent, borderWidth: 2, borderColor: colors.bg },
  deck: { flex: 1, marginHorizontal: spacing.lg },
  behind: { transform: [{ scale: 0.95 }, { translateY: 14 }], opacity: 0.6 },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: BOTTOM_INSET + spacing.md },
  middle: { alignItems: 'center', gap: 6 },
  count: { ...type.small, color: colors.textFaint },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, paddingBottom: 120 },
  emptyIcon: { width: 80, height: 80, borderRadius: radius.pill, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xl },
  emptyTitle: { ...type.title, fontSize: 24, color: colors.text, textAlign: 'center' },
  emptySub: { ...type.body, color: colors.textMuted, textAlign: 'center', marginTop: spacing.sm },
  emptyActions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.xl },
});

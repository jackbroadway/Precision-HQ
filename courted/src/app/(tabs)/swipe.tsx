import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { FilterSheet } from '@/components/swipe/filter-sheet';
import { MatchModal } from '@/components/swipe/match-modal';
import { PlayerCard } from '@/components/swipe/player-card';
import { SwipeCard, type SwipeDir, type SwipeHandle } from '@/components/swipe/swipe-card';
import { success, thud } from '@/lib/haptics';
import { BOTTOM_INSET } from '@/lib/layout';
import { LOCATIONS } from '@/lib/mock-data';
import { suggestGame } from '@/lib/smart';
import { DEFAULT_FILTERS, useApp } from '@/lib/store';
import { colors, radius, spacing, type } from '@/lib/theme';
import type { Player } from '@/types/models';

export default function SwipeScreen() {
  const { state, deck, swipe, undo, proposeGame, setFilters, resetDeck } = useApp();
  const cardRef = useRef<SwipeHandle>(null);
  const [match, setMatch] = useState<{ player: Player; matchId: string } | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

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
        <View>
          <IconButton icon="filter" label="Filters" onPress={() => setFiltersOpen(true)} />
          {filtersOn ? <View style={styles.filterDot} /> : null}
        </View>
      </View>

      <View style={styles.deck}>
        {top ? (
          <>
            {next ? (
              <View style={[StyleSheet.absoluteFill, styles.behind]} pointerEvents="none">
                <PlayerCard player={next} me={state.me} />
              </View>
            ) : null}
            <SwipeCard key={top.id} ref={cardRef} player={top} me={state.me} onSwiped={(dir) => onSwiped(top, dir)} />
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

      <FilterSheet visible={filtersOpen} value={state.filters} location={state.me.location} onApply={setFilters} onClose={() => setFiltersOpen(false)} />
      <MatchModal player={match?.player ?? null} me={state.me} onMessage={() => openChat(false)} onPropose={() => openChat(true)} onClose={() => setMatch(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  kicker: { ...type.label, color: colors.textMuted },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  loc: { ...type.heading, color: colors.text, fontSize: 22 },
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

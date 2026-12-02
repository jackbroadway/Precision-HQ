import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { CouplesSection } from '@/components/couples-section';
import { Icon } from '@/components/icon';
import { Screen, SectionLabel } from '@/components/screen';
import { VerifiedBadges } from '@/components/verified-badges';
import { select } from '@/lib/haptics';
import { BOTTOM_INSET } from '@/lib/layout';
import { playerById } from '@/lib/mock-data';
import { inTownLabel, RESULT_DELAY, startAtFor, timeAgo } from '@/lib/smart';
import { useApp } from '@/lib/store';
import { colors, radius, spacing, type } from '@/lib/theme';
import type { Message } from '@/types/models';

function preview(m: Message | undefined): string {
  if (!m) return '';
  if (m.kind === 'system') return m.text;
  if (m.kind === 'game') {
    const who = m.from === 'me' ? 'You proposed' : 'Invited you to';
    return `🎾 ${who} a ${m.game.mode === 'doubles' ? 'Double Date Doubles' : 'padel date'}`;
  }
  return m.from === 'me' ? `You: ${m.text}` : m.text;
}

/** Does this chat need me to do something with a game? */
function needsAction(msgs: Message[]): string | null {
  for (const m of msgs) {
    if (m.kind !== 'game') continue;
    const g = m.game;
    if (g.result?.state === 'awaiting' && g.result.claimedBy === 'them') return 'Confirm result';
    if (g.status === 'booked' && !g.result && !g.friendly && Date.now() >= (g.startAt ?? startAtFor(g.date, g.time)) + RESULT_DELAY) return 'Who won?';
    if (g.status === 'accepted') return 'Book court';
    if (g.status === 'pending' && m.from === 'them') return 'Game invite';
  }
  return null;
}

export default function MatchesScreen() {
  const { state } = useApp();
  const [tab, setTab] = useState<'singles' | 'couples'>('singles');
  const open = (matchId: string) => router.push({ pathname: '/chat/[matchId]', params: { matchId } });

  const fresh = state.matches.filter((m) => (state.messages[m.id] ?? []).length === 0);
  const convos = state.matches
    .filter((m) => (state.messages[m.id] ?? []).length > 0)
    .sort((a, b) => (state.messages[b.id].at(-1)?.at ?? 0) - (state.messages[a.id].at(-1)?.at ?? 0));

  const upcoming = Object.values(state.messages).flat()
    .filter((x) => x.kind === 'game' && x.game.status === 'booked' && !x.game.result).length;

  return (
    <Screen title="Matches" subtitle={`${state.matches.length} people want to play`} scroll>
      <View style={styles.segment}>
        {(['singles', 'couples'] as const).map((t) => (
          <Pressable key={t} onPress={() => { select(); setTab(t); }} style={[styles.segBtn, tab === t && styles.segOn]}
            accessibilityRole="tab" accessibilityState={{ selected: tab === t }}>
            <Text style={[styles.segText, tab === t && styles.segTextOn]}>{t === 'singles' ? 'Singles' : 'Couples'}</Text>
          </Pressable>
        ))}
      </View>

      {tab === 'couples' ? <CouplesSection /> : (
        <>
          {upcoming > 0 ? (
            <View style={styles.upcoming}>
              <Icon name="calendar" size={18} color={colors.onAccent} />
              <Text style={styles.upcomingText}>
                {upcoming === 1 ? '1 game booked in' : `${upcoming} games booked in`}{". Don't forget your racket."}
              </Text>
            </View>
          ) : null}

          <SectionLabel>New matches</SectionLabel>
          {fresh.length === 0 ? (
            <Text style={styles.muted}>Keep swiping, new matches show up here.</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.freshRow}>
              {fresh.map((m) => {
                const p = playerById(m.playerId);
                if (!p) return null;
                return (
                  <Pressable key={m.id} onPress={() => open(m.id)} style={styles.fresh} accessibilityLabel={`Open chat with ${p.name}`}>
                    <Avatar name={p.name} photo={p.photos[0]} gradient={p.gradient} size={72} ring />
                    <Text style={styles.freshName}>{p.name}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          <SectionLabel>Messages</SectionLabel>
          {convos.length === 0 ? (
            <Text style={styles.muted}>No chats yet. Say hi to a new match.</Text>
          ) : (
            <View style={styles.list}>
              {convos.map((m) => {
                const p = playerById(m.playerId);
                if (!p) return null;
                const msgs = state.messages[m.id];
                const last = msgs.at(-1);
                const action = needsAction(msgs);
                return (
                  <Pressable key={m.id} onPress={() => open(m.id)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
                    <Avatar name={p.name} photo={p.photos[0]} gradient={p.gradient} size={56} />
                    <View style={{ flex: 1 }}>
                      <View style={styles.rowTop}>
                        <Text style={styles.name}>{p.name}</Text>
                        <VerifiedBadges verified={p.verified} idVerified={p.idVerified} />
                        {m.couplesOpen ? <Icon name="people" size={14} color={colors.textMuted} /> : null}
                        <Text style={styles.time}>{last ? timeAgo(last.at) : ''}</Text>
                      </View>
                      <Text style={[styles.preview, m.unread && styles.previewUnread]} numberOfLines={1}>{preview(last)}</Text>
                      {action ? (
                        <View style={styles.action}><Text style={styles.actionText}>{action}</Text></View>
                      ) : (
                        <Text style={styles.town}>{inTownLabel(p.inTownUntil)}</Text>
                      )}
                    </View>
                    {m.unread ? <View style={styles.dot} /> : null}
                  </Pressable>
                );
              })}
            </View>
          )}
        </>
      )}
      <View style={{ height: BOTTOM_INSET }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm },
  segBtn: { flex: 1, paddingVertical: spacing.sm, borderRadius: radius.pill, alignItems: 'center' },
  segOn: { backgroundColor: colors.surfaceRaised },
  segText: { ...type.bodyStrong, color: colors.textMuted },
  segTextOn: { color: colors.text },
  upcoming: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.accent, marginTop: spacing.md },
  upcomingText: { ...type.bodyStrong, color: colors.onAccent, flex: 1 },
  muted: { ...type.body, color: colors.textMuted },
  freshRow: { gap: spacing.lg },
  fresh: { alignItems: 'center', gap: spacing.sm },
  freshName: { ...type.small, color: colors.text, fontWeight: '700' },
  list: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { ...type.bodyStrong, color: colors.text, fontSize: 17 },
  time: { ...type.small, color: colors.textFaint, marginLeft: 'auto' },
  preview: { ...type.body, color: colors.textMuted, marginTop: 2 },
  previewUnread: { color: colors.text, fontWeight: '600' },
  town: { ...type.small, color: colors.textFaint, marginTop: 2 },
  action: { alignSelf: 'flex-start', marginTop: 4, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: 'rgba(215,255,61,0.15)' },
  actionText: { ...type.small, color: colors.accent, fontWeight: '700', fontSize: 12 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
});

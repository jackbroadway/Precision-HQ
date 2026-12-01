import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Icon } from '@/components/icon';
import { Screen, SectionLabel } from '@/components/screen';
import { playerById } from '@/lib/mock-data';
import { inTownLabel, timeAgo } from '@/lib/smart';
import { useApp } from '@/lib/store';
import { colors, radius, spacing, type } from '@/lib/theme';
import { BOTTOM_INSET } from '@/lib/layout';
import type { Message } from '@/types/models';

function preview(m: Message | undefined): string {
  if (!m) return '';
  if (m.kind === 'game') {
    const who = m.from === 'me' ? 'You proposed' : 'Invited you to';
    return `🎾 ${who} a ${m.game.mode === 'doubles' ? 'Double Date Doubles' : 'padel date'}`;
  }
  return m.from === 'me' ? `You: ${m.text}` : m.text;
}

export default function MatchesScreen() {
  const { state } = useApp();
  const open = (matchId: string) => router.push({ pathname: '/chat/[matchId]', params: { matchId } });

  const fresh = state.matches.filter((m) => (state.messages[m.id] ?? []).length === 0);
  const convos = state.matches
    .filter((m) => (state.messages[m.id] ?? []).length > 0)
    .sort((a, b) => (state.messages[b.id].at(-1)?.at ?? 0) - (state.messages[a.id].at(-1)?.at ?? 0));

  const upcoming = state.matches.flatMap((m) =>
    (state.messages[m.id] ?? [])
      .filter((x) => x.kind === 'game' && x.game.status === 'accepted')
      .map((x) => ({ match: m, msg: x }))
  );

  return (
    <Screen title="Matches" subtitle={`${state.matches.length} people want to play`} scroll>
      {upcoming.length > 0 ? (
        <View style={styles.upcoming}>
          <Icon name="calendar" size={18} color={colors.onAccent} />
          <Text style={styles.upcomingText}>
            {upcoming.length === 1 ? '1 game booked in' : `${upcoming.length} games booked in`}{". Don't forget your racket."}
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
                <Avatar name={p.name} gradient={p.gradient} size={72} ring />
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
            const last = state.messages[m.id].at(-1);
            return (
              <Pressable key={m.id} onPress={() => open(m.id)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
                <Avatar name={p.name} gradient={p.gradient} size={56} />
                <View style={{ flex: 1 }}>
                  <View style={styles.rowTop}>
                    <Text style={styles.name}>{p.name}</Text>
                    {p.verified ? <Icon name="verified" size={14} color={colors.accent} /> : null}
                    <Text style={styles.time}>{last ? timeAgo(last.at) : ''}</Text>
                  </View>
                  <Text style={[styles.preview, m.unread && styles.previewUnread]} numberOfLines={1}>{preview(last)}</Text>
                  <Text style={styles.town}>{inTownLabel(p.inTownUntil)}</Text>
                </View>
                {m.unread ? <View style={styles.dot} /> : null}
              </Pressable>
            );
          })}
        </View>
      )}
      <View style={{ height: BOTTOM_INSET }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  upcoming: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.accent },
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
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
});

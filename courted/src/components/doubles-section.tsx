import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { SectionLabel } from '@/components/screen';
import { pairById } from '@/lib/mock-data';
import { timeAgo } from '@/lib/smart';
import { useApp } from '@/lib/store';
import { colors, radius, spacing, type } from '@/lib/theme';

/** Matches, Doubles tab: your pairs and your doubles matches (group chats). */
export function DoublesSection() {
  const { state, myPairs } = useApp();
  const open = (id: string) => router.push({ pathname: '/doubles/[id]', params: { id } });

  return (
    <View>
      <SectionLabel>Your pairs</SectionLabel>
      {myPairs.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>No pair yet</Text>
          <Text style={styles.muted}>Open a chat with a match and switch on Couples doubles in the menu. If you came as a couple, link your partner.</Text>
          <Button size="md" variant="secondary" label="Link my partner" icon="heart" onPress={() => router.push('/partner')} />
        </View>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {myPairs.map((p) => (
            <View key={p.key} style={styles.pairRow}>
              <View style={styles.duo}>
                <Avatar name={state.me.name} photo={state.me.photos[0]} size={40} />
                <View style={{ marginLeft: -12 }}><Avatar name={p.partnerName} photo={p.partnerPhoto} gradient={p.partnerGradient} size={40} /></View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>You + {p.partnerName}</Text>
                <Text style={styles.muted}>{p.kind === 'couple' ? 'Couple' : 'Matched here'}</Text>
              </View>
              <Pressable onPress={() => router.push('/swipe')} hitSlop={8}><Text style={styles.link}>Find pairs</Text></Pressable>
            </View>
          ))}
          {!myPairs.some((p) => p.kind === 'couple') ? (
            <Pressable onPress={() => router.push('/partner')}><Text style={styles.link}>Here with your partner? Link them</Text></Pressable>
          ) : null}
        </View>
      )}

      <SectionLabel>Doubles matches</SectionLabel>
      {state.doublesMatches.length === 0 ? (
        <Text style={styles.muted}>When you and another pair both swipe right, your group chat shows up here.</Text>
      ) : (
        <View style={{ gap: spacing.xs }}>
          {state.doublesMatches.map((d) => {
            const pair = pairById(d.pairId);
            if (!pair) return null;
            const last = state.messages[d.id]?.at(-1);
            return (
              <Pressable key={d.id} onPress={() => open(d.id)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
                <View style={styles.duo}>
                  <Avatar name={pair.names[0]} photo={pair.photos?.[0]} gradient={pair.gradients[0]} size={48} />
                  <View style={{ marginLeft: -16 }}><Avatar name={pair.names[1]} photo={pair.photos?.[1]} gradient={pair.gradients[1]} size={48} /></View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{pair.names[0]} & {pair.names[1]}</Text>
                  <Text style={[styles.muted, d.unread && { color: colors.text, fontWeight: '600' }]} numberOfLines={1}>
                    {last ? (last.kind === 'text' ? last.text : last.kind === 'game' ? '🎾 Game invite' : last.text) : 'New doubles match, say hi'}
                  </Text>
                </View>
                <Text style={styles.time}>{timeAgo(last?.at ?? d.createdAt)}</Text>
                {d.unread ? <View style={styles.dot} /> : null}
              </Pressable>
            );
          })}
        </View>
      )}

      <Pressable onPress={() => router.push('/invite-friends')} style={styles.invite}>
        <Icon name="sparkles" size={18} color={colors.onAccent} />
        <Text style={styles.inviteText}>Invite friends to grow doubles on your island</Text>
        <Icon name="chevron" size={14} color={colors.onAccent} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: spacing.md },
  cardTitle: { ...type.bodyStrong, color: colors.text },
  muted: { ...type.body, color: colors.textMuted },
  pairRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  duo: { flexDirection: 'row' },
  name: { ...type.bodyStrong, color: colors.text, fontSize: 17 },
  link: { ...type.small, color: colors.accent, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  time: { ...type.small, color: colors.textFaint },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
  invite: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.accent, marginTop: spacing.xl },
  inviteText: { ...type.bodyStrong, color: colors.onAccent, flex: 1 },
});

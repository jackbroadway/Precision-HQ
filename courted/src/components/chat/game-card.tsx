import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { formatDay } from '@/lib/smart';
import { colors, radius, spacing, type } from '@/lib/theme';
import type { GameProposal } from '@/types/models';

type Props = {
  game: GameProposal;
  fromMe: boolean;
  otherName: string;
  onAccept: () => void;
  onCounter: () => void;
};

const STATUS = {
  pending: { label: 'Waiting for reply', color: colors.gold },
  accepted: { label: 'Game on', color: colors.like },
  countered: { label: 'New time suggested', color: colors.textMuted },
} as const;

/** The "Propose a game" invite shown inside a chat. */
export function GameCard({ game, fromMe, otherName, onAccept, onCounter }: Props) {
  const status = STATUS[game.status];
  const doubles = game.mode === 'doubles';
  return (
    <View style={[styles.card, fromMe ? styles.mine : styles.theirs, game.status === 'accepted' && styles.accepted]}>
      <View style={styles.head}>
        <View style={styles.badge}>
          <Icon name="court" size={14} color={colors.onAccent} />
        </View>
        <Text style={styles.kicker}>{doubles ? 'Double Date Doubles' : 'Padel date'}</Text>
      </View>

      <Text style={styles.when}>
        {formatDay(game.date)}, {game.time}
      </Text>
      <View style={styles.line}>
        <Icon name="pin" size={14} color={colors.textMuted} />
        <Text style={styles.where}>{game.club}</Text>
      </View>
      {doubles ? (
        <View style={styles.line}>
          <Icon name="people" size={14} color={colors.textMuted} />
          <Text style={styles.where}>Bring a mate each, mixed doubles</Text>
        </View>
      ) : null}

      <View style={styles.statusRow}>
        <View style={[styles.dot, { backgroundColor: status.color }]} />
        <Text style={[styles.status, { color: status.color }]}>
          {game.status === 'pending' && !fromMe ? `${otherName} invited you` : status.label}
        </Text>
      </View>

      {!fromMe && game.status === 'pending' ? (
        <View style={styles.actions}>
          <View style={{ flex: 1 }}><Button size="md" label="I'm in" icon="check" onPress={onAccept} /></View>
          <View style={{ flex: 1 }}><Button size="md" variant="secondary" label="New time" onPress={onCounter} /></View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: '84%', padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 6 },
  mine: { alignSelf: 'flex-end' },
  theirs: { alignSelf: 'flex-start' },
  accepted: { borderColor: 'rgba(61,220,151,0.5)' },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 4 },
  badge: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  kicker: { ...type.label, color: colors.accent, fontSize: 11 },
  when: { ...type.heading, color: colors.text },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  where: { ...type.small, color: colors.textMuted },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  status: { ...type.small, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
});

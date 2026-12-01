import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Icon } from '@/components/icon';
import { SectionLabel } from '@/components/screen';
import { COUPLES, levelLabel, playerById } from '@/lib/mock-data';
import { useApp } from '@/lib/store';
import { colors, radius, spacing, type } from '@/lib/theme';

/**
 * Double Date Doubles for couples: once you and a match are a pair,
 * you can invite another matched couple to play mixed doubles.
 * Singles stay the main event; this is a bonus section.
 */
export function CouplesSection() {
  const { state, inviteCouple } = useApp();
  const pairs = state.matches.filter((m) => m.couplesOpen);
  const [pairId, setPairId] = useState<string | null>(null);
  const activePair = pairs.find((p) => p.id === pairId) ?? pairs[0];
  const couples = COUPLES.filter((c) => c.location === state.me.location);

  if (pairs.length === 0) {
    return (
      <View style={styles.empty}>
        <View style={styles.emptyIcon}><Icon name="people" size={30} color={colors.accent} /></View>
        <Text style={styles.emptyTitle}>Couples doubles</Text>
        <Text style={styles.emptySub}>
          Hit it off with a match? Team up and take on another couple at mixed doubles.
        </Text>
        <View style={styles.steps}>
          <Step n={1} text="Open a chat with your match" />
          <Step n={2} text="Tap the menu and turn on Couples doubles" />
          <Step n={3} text="Come back here and invite another couple" />
        </View>
        {state.matches[0] ? (
          <Button label="Open a chat" variant="secondary" icon="chat"
            onPress={() => router.push({ pathname: '/chat/[matchId]', params: { matchId: state.matches[0].id } })} />
        ) : null}
      </View>
    );
  }

  const partner = activePair ? playerById(activePair.playerId) : undefined;

  return (
    <View>
      <SectionLabel>Your pair</SectionLabel>
      <View style={styles.row}>
        {pairs.map((p) => {
          const pl = playerById(p.playerId);
          return pl ? <Chip key={p.id} label={`You + ${pl.name}`} selected={p.id === activePair?.id} onPress={() => setPairId(p.id)} /> : null;
        })}
      </View>

      <SectionLabel>Couples nearby</SectionLabel>
      <View style={{ gap: spacing.md }}>
        {couples.map((c) => {
          const invite = state.couplesInvites.find((i) => i.coupleId === c.id && i.matchId === activePair?.id);
          return (
            <View key={c.id} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.duo}>
                  <Avatar name={c.names[0]} gradient={c.gradients[0]} size={48} />
                  <View style={{ marginLeft: -14 }}><Avatar name={c.names[1]} gradient={c.gradients[1]} size={48} /></View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.names}>{c.names[0]} & {c.names[1]}</Text>
                  <Text style={styles.meta}>{levelLabel(c.level)} · {c.club}</Text>
                </View>
              </View>
              <Text style={styles.note}>“{c.note}”</Text>
              <View style={styles.line}>
                <Icon name="clock" size={13} color={colors.textMuted} />
                <Text style={styles.meta}>{c.availability}</Text>
              </View>
              {invite?.status === 'accepted' ? (
                <View style={styles.accepted}>
                  <Icon name="check" size={16} color={colors.like} />
                  <Text style={styles.acceptedText}>{`They're in! Sort the time in your chat with ${partner?.name ?? 'your match'}`}</Text>
                </View>
              ) : (
                <Button
                  size="md"
                  variant={invite ? 'secondary' : 'primary'}
                  disabled={!!invite || !activePair}
                  label={invite ? 'Invite sent' : 'Invite to play doubles'}
                  icon={invite ? 'check' : 'court'}
                  onPress={() => activePair && inviteCouple(activePair.id, c.id)}
                />
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

function Step({ n, text }: { n: number; text: string }) {
  return (
    <View style={styles.step}>
      <View style={styles.stepNum}><Text style={styles.stepNumText}>{n}</Text></View>
      <Text style={styles.stepText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xl },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { ...type.heading, color: colors.text },
  emptySub: { ...type.body, color: colors.textMuted, textAlign: 'center' },
  steps: { alignSelf: 'stretch', gap: spacing.md, marginVertical: spacing.md },
  step: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stepNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { ...type.small, color: colors.accent, fontWeight: '800' },
  stepText: { ...type.body, color: colors.text, flex: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  card: { padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: spacing.sm },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  duo: { flexDirection: 'row' },
  names: { ...type.bodyStrong, color: colors.text, fontSize: 17 },
  meta: { ...type.small, color: colors.textMuted },
  note: { ...type.body, color: colors.text, fontStyle: 'italic' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.xs },
  accepted: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: 'rgba(61,220,151,0.1)' },
  acceptedText: { ...type.small, color: colors.like, flex: 1, fontWeight: '600' },
});

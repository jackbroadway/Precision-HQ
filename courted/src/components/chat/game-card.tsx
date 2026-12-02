import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { DEMO } from '@/lib/demo';
import { AUTO_CONFIRM, CONFIRM_REMINDER, formatDay, hoursLeft, RESULT_DELAY, startAtFor } from '@/lib/smart';
import { colors, radius, spacing, type } from '@/lib/theme';
import type { GameProposal, Mate } from '@/types/models';

export type GameCardActions = {
  onAccept: () => void;
  onCounter: () => void;
  onBook: () => void;
  onBooked: () => void;
  onClaim: (outcome: 'won' | 'lost') => void;
  onResolve: (agree: boolean) => void;
  onPlayAgain: () => void;
  onFastForward: () => void;
  onInviteMate: () => void;
};

type Props = GameCardActions & { game: GameProposal; fromMe: boolean; otherName: string };

type Phase =
  | 'countered' | 'pending' | 'accepted' | 'booked' | 'askResult' | 'friendlyDone'
  | 'myClaim' | 'theirClaim' | 'confirmed' | 'disputed';

/** Current time, refreshed every 30 seconds so countdowns and phases stay fresh. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function phaseOf(g: GameProposal, now: number): Phase {
  if (g.status === 'countered') return 'countered';
  if (g.status === 'pending') return 'pending';
  if (g.status === 'accepted') return 'accepted';
  const r = g.result;
  if (r?.state === 'confirmed') return 'confirmed';
  if (r?.state === 'disputed') return 'disputed';
  if (r?.state === 'awaiting') return r.claimedBy === 'me' ? 'myClaim' : 'theirClaim';
  const start = g.startAt ?? startAtFor(g.date, g.time);
  if (now >= start + RESULT_DELAY) return g.friendly ? 'friendlyDone' : 'askResult';
  return 'booked';
}

/** A game inside a chat, from invite all the way to the result. */
export function GameCard({ game, fromMe, otherName, ...a }: Props) {
  const now = useNow();
  const phase = phaseOf(game, now);
  const doubles = game.mode === 'doubles';
  const r = game.result;
  const iWon = r ? (r.claimedBy === 'me' ? r.outcome === 'won' : r.outcome === 'lost') : false;
  const done = phase === 'confirmed' || phase === 'disputed' || phase === 'friendlyDone';
  const confirmedLook = phase === 'booked' || phase === 'askResult' || phase === 'myClaim' || phase === 'theirClaim';

  return (
    <View style={[
      styles.card,
      fromMe ? styles.mine : styles.theirs,
      confirmedLook && styles.booked,
      phase === 'countered' && styles.dim,
      phase === 'confirmed' && iWon && styles.won,
    ]}>
      <View style={styles.head}>
        <View style={styles.badge}><Icon name="court" size={14} color={colors.onAccent} /></View>
        <Text style={styles.kicker}>{doubles ? 'Double Date Doubles' : 'Padel date'}</Text>
        {game.friendly ? <Text style={styles.friendly}>Friendly</Text> : null}
      </View>

      <Text style={styles.when}>{formatDay(game.date)}, {game.time}</Text>
      <Line icon="pin" text={game.club} />
      {doubles ? <Line icon="people" text="Bring a mate each, mixed doubles" /> : null}

      {doubles && (phase === 'accepted' || confirmedLook) ? (
        <View style={styles.mates}>
          <MateRow who="Your mate" mate={game.myMate} onInvite={a.onInviteMate} />
          <MateRow who={`${otherName}'s mate`} mate={game.theirMate} />
        </View>
      ) : null}

      {/* What happens next */}
      {phase === 'countered' ? <Status color={colors.textMuted} text="New time suggested below" /> : null}

      {phase === 'pending' && fromMe ? <Status color={colors.gold} text={`Waiting for ${otherName}`} /> : null}
      {phase === 'pending' && !fromMe ? (
        <>
          <Status color={colors.gold} text={`${otherName} invited you`} />
          <Row>
            <Button size="md" label="Accept" icon="check" onPress={a.onAccept} />
            <Button size="md" variant="secondary" label="New time" onPress={a.onCounter} />
          </Row>
        </>
      ) : null}

      {phase === 'accepted' ? (
        <>
          <Status color={colors.like} text="You're both in. Grab the court" />
          <View style={styles.stack}>
            <Button size="md" label="Book this court" icon="calendar" onPress={a.onBook} />
            <Button size="md" variant="secondary" label="I booked it" icon="check" onPress={a.onBooked} />
          </View>
        </>
      ) : null}

      {phase === 'booked' ? (
        <>
          <Status color={colors.like} text={`Confirmed · booked by ${game.bookedBy === 'me' ? 'you' : otherName}`} />
          <Line icon="bell" text="We'll remind you both 1 hour before" />
          {DEMO ? (
            <Pressable onPress={a.onFastForward} hitSlop={8}>
              <Text style={styles.demo}>Demo: skip to after the game</Text>
            </Pressable>
          ) : null}
        </>
      ) : null}

      {phase === 'askResult' ? (
        <View style={styles.result}>
          <Text style={styles.resultTitle}>How did it go? 🎾</Text>
          <Row>
            <Button size="md" label="We won" icon="trophy" onPress={() => a.onClaim('won')} />
            <Button size="md" variant="secondary" label="We lost" onPress={() => a.onClaim('lost')} />
          </Row>
        </View>
      ) : null}

      {phase === 'myClaim' && r ? (
        <View style={styles.result}>
          <Text style={styles.resultTitle}>You said you {r.outcome}</Text>
          <Text style={styles.resultSub}>
            {`Waiting for ${otherName} to confirm. If they don't answer, it confirms itself in ${hoursLeft(r.claimedAt, AUTO_CONFIRM)} hours.`}
          </Text>
        </View>
      ) : null}

      {phase === 'theirClaim' && r ? (
        <View style={styles.result}>
          <Text style={styles.resultTitle}>{otherName} says they {r.outcome}. Right?</Text>
          <Text style={styles.resultSub}>
            {now - r.claimedAt > CONFIRM_REMINDER ? 'Reminder: ' : ''}
            No answer in {hoursLeft(r.claimedAt, AUTO_CONFIRM)} hours and it counts as they said.
          </Text>
          <Row>
            <Button size="md" label="Confirm" icon="check" onPress={() => a.onResolve(true)} />
            <Button size="md" variant="secondary" label="Not right" onPress={() => a.onResolve(false)} />
          </Row>
        </View>
      ) : null}

      {phase === 'confirmed' && r ? (
        <View style={styles.result}>
          <Text style={[styles.resultTitle, iWon && { color: colors.accent }]}>{iWon ? 'You won 🏆' : 'You lost, next time 💪'}</Text>
          <Text style={styles.resultSub}>
            {game.friendly ? "Friendly game, levels don't change." : 'Result confirmed and counted towards your level.'}
          </Text>
        </View>
      ) : null}

      {phase === 'disputed' ? (
        <View style={styles.result}>
          <Text style={styles.resultTitle}>Result not agreed</Text>
          <Text style={styles.resultSub}>{"This game won't count towards anyone's level."}</Text>
        </View>
      ) : null}

      {phase === 'friendlyDone' ? (
        <View style={styles.result}>
          <Text style={styles.resultTitle}>Hope it was fun 🎾</Text>
          <Text style={styles.resultSub}>Friendly game, no score kept.</Text>
        </View>
      ) : null}

      {done ? (
        <View style={{ marginTop: spacing.md }}>
          <Button size="md" variant="secondary" label="Play again" icon="repeat" onPress={a.onPlayAgain} />
        </View>
      ) : null}
    </View>
  );
}

function MateRow({ who, mate, onInvite }: { who: string; mate?: Mate; onInvite?: () => void }) {
  const joined = mate?.status === 'joined';
  return (
    <View style={styles.mateRow}>
      <View style={[styles.mateDot, joined && styles.mateDotOn]}>
        {joined ? <Icon name="check" size={11} color={colors.onAccent} /> : null}
      </View>
      <Text style={styles.mateText} numberOfLines={1}>
        {who}: {joined ? mate?.name ?? 'joined' : mate ? 'invite sent' : onInvite ? 'not invited' : 'waiting'}
      </Text>
      {onInvite && !joined ? (
        <Pressable onPress={onInvite} hitSlop={8} accessibilityRole="button">
          <Text style={styles.mateLink}>{mate ? 'Send again' : 'Invite'}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Line({ icon, text }: { icon: 'pin' | 'people' | 'bell'; text: string }) {
  return (
    <View style={styles.line}>
      <Icon name={icon} size={14} color={colors.textMuted} />
      <Text style={styles.lineText}>{text}</Text>
    </View>
  );
}

function Status({ color, text }: { color: string; text: string }) {
  return (
    <View style={styles.statusRow}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.status, { color }]}>{text}</Text>
    </View>
  );
}

function Row({ children }: { children: React.ReactNode[] }) {
  return (
    <View style={styles.row}>
      {children.map((c, i) => <View key={i} style={{ flex: 1 }}>{c}</View>)}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: '86%', padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 6 },
  mine: { alignSelf: 'flex-end' },
  theirs: { alignSelf: 'flex-start' },
  booked: { borderColor: 'rgba(61,220,151,0.45)' },
  won: { borderColor: colors.accent },
  dim: { opacity: 0.5 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 4 },
  badge: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  kicker: { ...type.label, color: colors.accent, fontSize: 11, flex: 1 },
  friendly: { ...type.small, color: colors.textMuted, fontSize: 11 },
  when: { ...type.heading, color: colors.text },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  lineText: { ...type.small, color: colors.textMuted, flex: 1 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  status: { ...type.small, fontWeight: '700' },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  stack: { gap: spacing.sm, marginTop: spacing.md },
  mates: { marginTop: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceRaised, gap: spacing.sm },
  mateRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  mateDot: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  mateDotOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  mateText: { ...type.small, color: colors.text, flex: 1 },
  mateLink: { ...type.small, color: colors.accent, fontWeight: '700' },
  demo: { ...type.small, color: colors.textFaint, textDecorationLine: 'underline', marginTop: spacing.sm },
  result: { marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, gap: 4 },
  resultTitle: { ...type.heading, color: colors.text, fontSize: 18 },
  resultSub: { ...type.small, color: colors.textMuted },
});

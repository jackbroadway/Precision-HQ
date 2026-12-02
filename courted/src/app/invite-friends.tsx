import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Icon, type IconName } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { APP_NAME } from '@/lib/brand';
import { inviteFromContacts } from '@/lib/contacts';
import { DEMO } from '@/lib/demo';
import { success, tap } from '@/lib/haptics';
import { LOCATIONS } from '@/lib/mock-data';
import { hoursUntil } from '@/lib/smart';
import { useApp } from '@/lib/store';
import { colors, radius, spacing, type } from '@/lib/theme';

const REWARDS: { at: number; icon: IconName; title: string; text: string }[] = [
  { at: 1, icon: 'bolt', title: '24 hour Boost', text: 'For every friend who joins. Shown first on your island. They get one too.' },
  { at: 3, icon: 'trophy', title: 'Founding player badge', text: 'On your profile for good. Only for the people who built the scene.' },
  { at: 10, icon: 'sparkles', title: '3 months free Premium', text: 'Unlocked the day Premium launches.' },
];

/**
 * Invite friends and earn rewards. A friend counts once they finish their
 * profile and pass the selfie check, so fake accounts never count. Rewards
 * are worked out on the server (my_referral_stats, qualify_referral).
 */
export default function InviteFriends() {
  const { state, simulateReferral } = useApp();
  const r = state.referral;
  const island = LOCATIONS[state.me.location].name;
  const link = Linking.createURL(`/join/${r.code}`);
  const message = (name: string) =>
    `Hey ${name}! I'm on ${APP_NAME}, the padel dating app in ${island}. Your first date is a game of padel 🎾 Join with my code ${r.code} and we both get a Boost: ${link}`;

  const afterSend = () => {
    // Demo only: a friend joins and gets verified shortly after.
    if (DEMO) setTimeout(() => { simulateReferral(); success(); }, 5000);
  };

  const share = async () => {
    tap();
    const res = await Share.share({ message: message('there') }).catch(() => null);
    if (res && res.action !== Share.dismissedAction) afterSend();
  };
  const pick = async () => { if (await inviteFromContacts(message)) afterSend(); };

  const next = REWARDS.find((x) => r.qualified < x.at);
  const boostHours = hoursUntil(r.boostUntil);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}><IconButton icon="back" label="Back" onPress={() => router.back()} /></View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title}>Invite friends,{'\n'}get rewards</Text>
        <Text style={styles.sub}>The more players on {island}, the better your matches. Every friend who joins gets you both a Boost.</Text>

        <View style={styles.stats}>
          <Stat value={r.qualified} label="Joined" />
          <Stat value={r.pending} label="Waiting to verify" />
          <Stat value={boostHours} label="Boost hours left" />
        </View>

        {next ? (
          <View style={styles.progressCard}>
            <Text style={styles.progressTitle}>{next.at - r.qualified} more to {next.title.toLowerCase()}</Text>
            <View style={styles.track}><View style={[styles.fill, { width: `${Math.min(100, (r.qualified / next.at) * 100)}%` }]} /></View>
          </View>
        ) : null}

        <View style={styles.actions}>
          <Button label="Pick from contacts" icon="person" onPress={pick} />
          <Button label="Share my link" variant="secondary" icon="send" onPress={share} />
        </View>

        <Pressable onPress={share} style={styles.codeBox} accessibilityLabel="Your invite code">
          <Text style={styles.codeLabel}>Your invite code</Text>
          <Text style={styles.code}>{r.code}</Text>
        </Pressable>

        <Text style={styles.section}>Rewards</Text>
        {REWARDS.map((x) => {
          const done = r.qualified >= x.at;
          return (
            <View key={x.at} style={[styles.reward, done && styles.rewardDone]}>
              <View style={[styles.rewardIcon, done && { backgroundColor: colors.accent }]}>
                <Icon name={x.icon} size={18} color={done ? colors.onAccent : colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rewardTitle}>{x.at === 1 ? 'Every friend' : `${x.at} friends`}: {x.title}</Text>
                <Text style={styles.rewardText}>{x.text}</Text>
              </View>
              {done ? <Icon name="check" size={18} color={colors.like} /> : null}
            </View>
          );
        })}

        <View style={styles.note}>
          <Icon name="shield" size={14} color={colors.textMuted} />
          <Text style={styles.noteText}>
            A friend counts once they finish their profile and pass the selfie check, so it stays real people only. We never upload your contacts.
          </Text>
        </View>
        {DEMO ? <Text style={styles.demo}>Preview mode: sample numbers. Sending an invite adds a pretend friend after a few seconds.</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statNum}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  top: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm },
  body: { padding: spacing.xl, paddingBottom: 60, gap: spacing.md },
  title: { ...type.title, fontSize: 34, lineHeight: 38, color: colors.text },
  sub: { ...type.body, color: colors.textMuted },
  stats: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  stat: { flex: 1, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  statNum: { ...type.title, color: colors.accent },
  statLabel: { ...type.small, color: colors.textMuted, textAlign: 'center' },
  progressCard: { padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: spacing.sm },
  progressTitle: { ...type.bodyStrong, color: colors.text },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.accent },
  actions: { gap: spacing.sm, marginTop: spacing.sm },
  codeBox: { alignItems: 'center', padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong },
  codeLabel: { ...type.small, color: colors.textMuted },
  code: { fontSize: 30, fontWeight: '800', letterSpacing: 6, color: colors.text, marginTop: 4 },
  section: { ...type.label, color: colors.textMuted, marginTop: spacing.lg },
  reward: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  rewardDone: { borderColor: colors.accent },
  rewardIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  rewardTitle: { ...type.bodyStrong, color: colors.text },
  rewardText: { ...type.small, color: colors.textMuted, marginTop: 2 },
  note: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  noteText: { ...type.small, color: colors.textMuted, flex: 1 },
  demo: { ...type.small, color: colors.gold },
});

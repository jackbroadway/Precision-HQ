import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useState } from 'react';

import { Chip } from '@/components/chip';
import { Icon, type IconName } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { PhotoGrid } from '@/components/photo-grid';
import { Screen, SectionLabel } from '@/components/screen';
import { VerifiedBadges } from '@/components/verified-badges';
import { tap } from '@/lib/haptics';
import { BOTTOM_INSET } from '@/lib/layout';
import { levelLabel, LOCATIONS } from '@/lib/mock-data';
import { bandProgress, BANDS, levelFor, PROVISIONAL_GAMES } from '@/lib/rating';
import { inTownLabel } from '@/lib/smart';
import { LOGIN_ENABLED, saveRelationship } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { DEMO } from '@/lib/demo';
import { supabase } from '@/lib/supabase';
import { useApp } from '@/lib/store';
import { colors, radius, spacing, type } from '@/lib/theme';
import type { MyProfile } from '@/types/models';

/** Smart nudges: what would get this person more matches. */
function profileStrength(me: MyProfile) {
  const checks: { done: boolean; tip: string }[] = [
    { done: me.name.length > 1 && me.name !== 'You', tip: 'Add your name' },
    { done: me.photos.length >= 3, tip: 'Add at least 3 photos, profiles with more get more matches' },
    { done: !!me.instagram, tip: 'Add your Instagram, matches love a peek' },
    { done: me.bio.length >= 40, tip: 'Write a longer bio, people read it' },
    { done: me.homeClubs.length >= 2, tip: 'Add a second home club for more matches' },
    { done: me.availability.length >= 3, tip: 'Add more free slots so we can suggest games' },
    { done: !!me.nextStop, tip: 'Add your next stop to meet people before you land' },
    { done: me.verified, tip: 'Verify with a selfie to get the blue tick' },
    { done: me.idVerified, tip: 'Add an ID check for the gold badge, people trust it most' },
  ];
  const done = checks.filter((c) => c.done).length;
  return { pct: Math.round((done / checks.length) * 100), next: checks.find((c) => !c.done)?.tip };
}

export default function ProfileScreen() {
  const { state, updateMe, resetAll, setPartner } = useApp();
  const { signOut, session, profile } = useAuth();

  // Switch between dating and doubles with a partner.
  const changeHereFor = () =>
    Alert.alert("What are you here for?", me.relationship === 'couple' && state.partner?.status === 'linked'
      ? `Switching to dating unlinks you and ${state.partner.name ?? 'your partner'}. You both go back to single.`
      : undefined, [
      {
        text: 'Dating (single)', onPress: async () => {
          if (me.relationship === 'single') return;
          try { await saveRelationship('single'); } catch { Alert.alert("Couldn't save that", 'Try again.'); return; }
          setPartner(null);
          updateMe({ relationship: 'single' });
        },
      },
      {
        text: 'Doubles with my partner', onPress: async () => {
          if (me.relationship !== 'couple') {
            try { await saveRelationship('couple'); } catch { Alert.alert("Couldn't save that", 'Try again.'); return; }
            updateMe({ relationship: 'couple' });
          }
          router.push('/partner');
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);

  const signOutAll = async () => { await signOut(); resetAll(); router.replace('/'); };

  // Permanent: server removes photos, then the account, and everything cascades.
  const deleteAccount = () =>
    Alert.alert('Delete your account?', 'This permanently deletes your profile, photos, matches and messages. It cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete forever', style: 'destructive', onPress: async () => {
          if (LOGIN_ENABLED) {
            const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
            if (error) { Alert.alert("Couldn't delete your account", 'Check your connection and try again.'); return; }
          }
          await signOutAll();
        },
      },
    ]);
  const me = state.me;
  const [push, setPush] = useState(true);
  const strength = profileStrength(me);
  const name = me.name === 'You' ? 'Your name' : me.name;
  const level = levelFor(state.rating);
  const nextBand = BANDS[BANDS.findIndex((b) => b.level === level) + 1];
  const results = Object.values(state.messages).flat().flatMap((m) =>
    m.kind === 'game' && m.game.result?.state === 'confirmed' && !m.game.friendly ? [m.game.result] : []);
  const wins = results.filter((r) => (r.claimedBy === 'me' ? r.outcome === 'won' : r.outcome === 'lost')).length;

  return (
    <Screen
      title="Profile"
      right={<IconButton icon="edit" label="Edit profile" onPress={() => router.push('/onboarding')} />}
      scroll>
      <View style={styles.card}>
        <LinearGradient colors={['#2B3A10', '#14161A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={styles.cardTop}>
          {me.photos[0] ? (
            <Image source={{ uri: me.photos[0] }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={styles.avatar}><Text style={styles.avatarText}>{name.charAt(0)}</Text></View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{name}</Text>
            <VerifiedBadges verified={me.verified} idVerified={me.idVerified} labels />
            {state.referral.founding ? <Text style={styles.founding}>🏆 Founding player</Text> : null}
            <View style={styles.locRow}>
              <Icon name="pin" size={14} color={colors.accent} />
              <Text style={styles.loc}>{LOCATIONS[me.location].name}</Text>
            </View>
          </View>
        </View>
        <View style={styles.tags}>
          {me.level ? <Chip tone="accent" icon="level" label={levelLabel(me.level)} /> : null}
          <Chip tone="glass" icon="plane" label={inTownLabel(me.inTownUntil)} />
        </View>
        {me.bio ? <Text style={styles.bio}>{me.bio}</Text> : null}
      </View>

      <Pressable onPress={() => router.push('/invite-friends')} style={styles.inviteCard}>
        <Icon name="sparkles" size={22} color={colors.onAccent} />
        <View style={{ flex: 1 }}>
          <Text style={styles.inviteTitle}>Invite friends, get Boosts</Text>
          <Text style={styles.inviteSub}>{`${state.referral.qualified} joined so far. Every friend gets you both a 24 hour Boost.`}</Text>
        </View>
        <Icon name="chevron" size={14} color={colors.onAccent} />
      </Pressable>

      <View style={styles.strength}>
        <View style={styles.strengthHead}>
          <Text style={styles.strengthTitle}>Profile strength</Text>
          <Text style={styles.strengthPct}>{strength.pct}%</Text>
        </View>
        <View style={styles.track}><View style={[styles.fill, { width: `${strength.pct}%` }]} /></View>
        {strength.next ? (
          <View style={styles.tipRow}>
            <Icon name="sparkles" size={13} color={colors.accent} />
            <Text style={styles.tip}>{strength.next}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.level}>
        <View style={styles.strengthHead}>
          <Text style={styles.strengthTitle}>{levelLabel(level)}</Text>
          <Text style={styles.levelNext}>{nextBand ? `Next: ${levelLabel(nextBand.level)}` : 'Top level 🔥'}</Text>
        </View>
        <View style={styles.track}><View style={[styles.fill, { width: `${Math.round(bandProgress(state.rating) * 100)}%` }]} /></View>
        <Text style={styles.tip}>
          {state.gamesPlayed < PROVISIONAL_GAMES
            ? `Your level settles over your first ${PROVISIONAL_GAMES} games. Beat stronger players to move up faster.`
            : 'Win confirmed games to move up. Friendly games never count.'}
        </Text>
      </View>

      <View style={styles.stats}>
        <Stat value={state.matches.length} label="Matches" />
        <Stat value={results.length} label="Games played" />
        <Stat value={wins} label="Wins" />
      </View>

      <SectionLabel>{`Photos (${me.photos.length}/6)`}</SectionLabel>
      <PhotoGrid photos={me.photos} onChange={(photos) => updateMe({ photos })} />

      <SectionLabel>Padel</SectionLabel>
      <Group>
        <Row icon="level" label="Level" value={me.level ? levelLabel(me.level) : 'Not set'} />
        <Row icon="court" label="Home clubs" value={me.homeClubs.join(', ') || 'None yet'} />
        <Row icon="clock" label="Free to play" value={`${me.availability.length} slots a week`} last />
      </Group>

      <SectionLabel>Doubles</SectionLabel>
      <Group>
        <Row icon="heart" label="Here for" value={me.relationship === 'couple' ? 'Doubles with partner' : 'Dating'} onPress={changeHereFor} />
        <Row icon="people" label="Partner" value={state.partner?.status === 'linked' ? state.partner.name : state.partner ? 'Invite sent' : 'Link partner'} onPress={() => router.push('/partner')} last />
      </Group>

      <SectionLabel>Travel</SectionLabel>
      <Group>
        <Row icon="pin" label="Playing in" value={LOCATIONS[me.location].name} />
        <Row icon="calendar" label="In town" value={inTownLabel(me.inTownUntil)} />
        <Row icon="plane" label="Next stop" value={me.nextStop || 'Add one'} last />
      </Group>

      <SectionLabel>Socials</SectionLabel>
      <Group>
        <Row icon="instagram" label="Instagram" value={me.instagram ? `@${me.instagram}` : 'Add in Edit profile'} last />
      </Group>
      <Text style={styles.footnote}>Only people you match with can see your Instagram.</Text>

      <SectionLabel>Safety</SectionLabel>
      <Group>
        <Row icon="verified" label="Verification" value={me.idVerified ? 'ID verified' : me.verified ? 'Selfie verified' : 'Get verified'} onPress={() => router.push('/verify')} />
        <Row icon="shield" label="Blocked" value={`${state.blocked.length}`} last />
      </Group>

      {profile?.is_admin || DEMO ? (
        <>
          <SectionLabel>Team</SectionLabel>
          <Group>
            <Row icon="flag" label={DEMO ? 'Admin (preview)' : 'Admin'} value="Reports" onPress={() => router.push('/admin')} last />
          </Group>
        </>
      ) : null}

      <SectionLabel>Legal</SectionLabel>
      <Group>
        <Row icon="shield" label="Privacy policy" onPress={() => router.push('/legal/privacy')} />
        <Row icon="globe" label="Terms of use" onPress={() => router.push('/legal/terms')} />
        <Row icon="people" label="Community guidelines" onPress={() => router.push('/legal/guidelines')} last />
      </Group>

      <SectionLabel>Settings</SectionLabel>
      <Group>
        <View style={styles.row}>
          <Icon name="bell" size={18} color={colors.textMuted} />
          <Text style={styles.rowLabel}>Notifications</Text>
          <Switch value={push} onValueChange={setPush} trackColor={{ true: colors.accent, false: colors.surfaceRaised }} thumbColor="#fff" />
        </View>
        <Row icon="logout" label="Sign out" onPress={signOutAll} />
        <Row icon="close" label="Delete account" danger onPress={deleteAccount} last />
      </Group>

      <Text style={styles.footer}>{session?.user.email ? `Signed in as ${session.user.email}` : 'Preview mode, nothing is saved yet'}</Text>
      <View style={{ height: BOTTOM_INSET }} />
    </Screen>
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

function Group({ children }: { children: React.ReactNode }) {
  return <View style={styles.group}>{children}</View>;
}

function Row({ icon, label, value, onPress, danger, last }: {
  icon: IconName; label: string; value?: string; onPress?: () => void; danger?: boolean; last?: boolean;
}) {
  const content = (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <Icon name={icon} size={18} color={danger ? colors.pass : colors.textMuted} />
      <Text style={[styles.rowLabel, danger && { color: colors.pass }]}>{label}</Text>
      {value ? <Text style={styles.rowValue} numberOfLines={1}>{value}</Text> : null}
      {onPress ? <Icon name="chevron" size={14} color={colors.textFaint} /> : null}
    </View>
  );
  if (!onPress) return content;
  return <Pressable onPress={() => { tap(); onPress(); }} style={({ pressed }) => pressed && { opacity: 0.6 }}>{content}</Pressable>;
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, overflow: 'hidden', padding: spacing.xl, gap: spacing.lg, borderWidth: 1, borderColor: colors.border },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 32, fontWeight: '900', color: colors.onAccent },
  name: { ...type.title, color: colors.text },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  loc: { ...type.small, color: colors.textMuted },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  bio: { ...type.body, color: colors.text },
  strength: { marginTop: spacing.lg, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: spacing.sm },
  strengthHead: { flexDirection: 'row', justifyContent: 'space-between' },
  strengthTitle: { ...type.bodyStrong, color: colors.text },
  strengthPct: { ...type.bodyStrong, color: colors.accent },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.accent },
  tipRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tip: { ...type.small, color: colors.textMuted, flex: 1 },
  stats: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  stat: { flex: 1, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  statNum: { ...type.title, color: colors.text },
  statLabel: { ...type.small, color: colors.textMuted, textAlign: 'center' },
  group: { borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowLabel: { ...type.bodyStrong, color: colors.text, flex: 1 },
  rowValue: { ...type.body, color: colors.textMuted, maxWidth: '50%', textAlign: 'right' },
  level: { marginTop: spacing.lg, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: spacing.sm },
  levelNext: { ...type.small, color: colors.textMuted },
  footnote: { ...type.small, color: colors.textFaint, marginTop: spacing.sm },
  founding: { ...type.small, color: colors.gold, fontWeight: '700', marginTop: 4 },
  inviteCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.accent, marginTop: spacing.lg },
  inviteTitle: { ...type.bodyStrong, color: colors.onAccent },
  inviteSub: { ...type.small, color: colors.onAccent, opacity: 0.8 },
  footer: { ...type.small, color: colors.textFaint, textAlign: 'center', marginTop: spacing.xxl },
});

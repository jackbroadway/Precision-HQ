import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { friendly } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { DEMO } from '@/lib/demo';
import { success } from '@/lib/haptics';
import { supabase } from '@/lib/supabase';
import { colors, radius, spacing, type } from '@/lib/theme';

type Info = { club: string; area: string; starts_at: string; inviter_name: string; already_joined: boolean };

const SAMPLE: Info = {
  club: 'Samui Padel Club', area: 'Bophut', inviter_name: 'Alex', already_joined: false,
  starts_at: new Date(Date.now() + 2 * 86400000).toISOString(),
};

/**
 * Where a "bring a mate" link lands. Shows only the club, time and the
 * inviter's first name; joining needs an account so everyone stays verified.
 */
export default function InviteScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { session } = useAuth();
  const [info, setInfo] = useState<Info | null>(DEMO ? SAMPLE : null);
  const [loading, setLoading] = useState(!DEMO && !!session);
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (DEMO || !session) return;
    supabase.rpc('game_invite_info', { t: token }).then(({ data, error: e }) => {
      if (e) setError(friendly(e));
      else if (!data?.length) setError('This invite link is not valid any more.');
      else setInfo(data[0] as Info);
      setLoading(false);
    });
  }, [token, session]);

  const join = async () => {
    setError(null);
    if (DEMO) { setJoined(true); success(); return; }
    const { error: e } = await supabase.rpc('join_game_invite', { t: token });
    if (e) setError(friendly(e));
    else { setJoined(true); success(); }
  };

  const when = info ? new Date(info.starts_at) : null;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        <IconButton icon="back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </View>
      <View style={styles.body}>
        <View style={styles.badge}><Icon name="people" size={30} color={colors.onAccent} /></View>
        <Text style={styles.kicker}>Double Date Doubles</Text>

        {loading ? <ActivityIndicator color={colors.accent} /> : null}

        {!loading && !session && !DEMO ? (
          <>
            <Text style={styles.title}>{"You've been invited to play"}</Text>
            <Text style={styles.sub}>Create a free account to see the game and join. Everyone on the app is 18+ and can verify with a selfie.</Text>
            <Button label="Create account" onPress={() => router.push('/sign-up')} />
          </>
        ) : null}

        {info && when ? (
          <>
            <Text style={styles.title}>{info.inviter_name} wants you on court</Text>
            <View style={styles.card}>
              <Text style={styles.when}>
                {when.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })},{' '}
                {when.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' })}
              </Text>
              <View style={styles.line}><Icon name="pin" size={14} color={colors.textMuted} /><Text style={styles.lineText}>{info.club}, {info.area}</Text></View>
              <View style={styles.line}><Icon name="court" size={14} color={colors.textMuted} /><Text style={styles.lineText}>Mixed doubles, you team up with {info.inviter_name}</Text></View>
            </View>
            {joined || info.already_joined ? (
              <View style={styles.done}>
                <Icon name="check" size={18} color={colors.like} />
                <Text style={styles.doneText}>{"You're in! See you on court."}</Text>
              </View>
            ) : (
              <Button label="Join the game" icon="check" onPress={join} />
            )}
            {DEMO ? <Text style={styles.demo}>Preview mode: sample invite.</Text> : null}
          </>
        ) : null}

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  top: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm },
  body: { flex: 1, padding: spacing.xl, gap: spacing.lg },
  badge: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  kicker: { ...type.label, color: colors.accent },
  title: { ...type.title, color: colors.text },
  sub: { ...type.body, color: colors.textMuted },
  card: { padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: spacing.sm },
  when: { ...type.heading, color: colors.text },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  lineText: { ...type.body, color: colors.textMuted, flex: 1 },
  done: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: 'rgba(61,220,151,0.1)' },
  doneText: { ...type.bodyStrong, color: colors.like },
  demo: { ...type.small, color: colors.gold },
  error: { ...type.bodyStrong, color: colors.pass },
});

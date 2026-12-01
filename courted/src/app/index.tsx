import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { useAuth } from '@/lib/auth';
import { isSupabaseConfigured } from '@/lib/supabase';
import { colors, spacing, type } from '@/lib/theme';

/** Faint padel court drawn with lines, sits behind the welcome copy. */
function Court() {
  return (
    <View style={styles.court} pointerEvents="none">
      <View style={styles.net} />
      <View style={[styles.service, { top: '22%' }]} />
      <View style={[styles.service, { bottom: '22%' }]} />
      <View style={[styles.centre, { top: '22%', bottom: '50%' }]} />
      <View style={[styles.centre, { top: '50%', bottom: '22%' }]} />
    </View>
  );
}

export default function WelcomeScreen() {
  const { loading, session, profile } = useAuth();
  // Already signed in: go straight in (or finish setting up).
  if (loading) return <View style={styles.root} />;
  if (session && profile?.onboarded) return <Redirect href="/swipe" />;
  if (session && profile) return <Redirect href="/onboarding" />;
  if (session) return <Redirect href="/sign-up" />;

  return (
    <View style={styles.root}>
      <LinearGradient colors={['#1A2410', colors.bg]} locations={[0, 0.7]} style={StyleSheet.absoluteFill} />
      <Animated.View entering={FadeIn.duration(1200)} style={StyleSheet.absoluteFill}>
        <Court />
      </Animated.View>

      <SafeAreaView style={styles.safe}>
        <Animated.View entering={FadeInDown.duration(600)} style={styles.brand}>
          <Text style={styles.wordmark}>courted</Text>
          <View style={styles.ball} />
        </Animated.View>

        <View style={{ flex: 1 }} />

        <Animated.View entering={FadeInDown.delay(150).duration(600)}>
          <Text style={styles.headline}>Swipe.{'\n'}Match.{'\n'}<Text style={{ color: colors.accent }}>Meet on court.</Text></Text>
          <Text style={styles.sub}>
            The dating app where your first date is a game of padel. Now live in Koh Samui and Canggu.
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).duration(600)} style={styles.actions}>
          <Button label="Get started" onPress={() => router.push('/sign-up')} />
          <Button label="I already have an account" variant="ghost" onPress={() => router.push('/sign-up')} />
          <Text style={styles.legal}>18+ only. Be kind on and off the court.</Text>
          {!isSupabaseConfigured && __DEV__ ? <Text style={styles.dev}>Dev: Supabase keys not set</Text> : null}
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

const line = 'rgba(215,255,61,0.10)';
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safe: { flex: 1, paddingHorizontal: spacing.xl },
  court: {
    position: 'absolute', top: '8%', bottom: '30%', left: '14%', right: '14%',
    borderWidth: 2, borderColor: line, borderRadius: 6, transform: [{ perspective: 600 }, { rotateX: '35deg' }],
  },
  net: { position: 'absolute', top: '50%', left: -12, right: -12, height: 3, backgroundColor: 'rgba(215,255,61,0.18)' },
  service: { position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: line },
  centre: { position: 'absolute', left: '50%', width: 2, backgroundColor: line },
  brand: { flexDirection: 'row', alignItems: 'flex-start', marginTop: spacing.lg },
  wordmark: { color: colors.text, fontSize: 30, fontWeight: '900', letterSpacing: -1.2 },
  ball: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent, marginLeft: 3, marginTop: 6 },
  headline: { ...type.display, fontSize: 52, lineHeight: 54, color: colors.text },
  sub: { ...type.body, color: colors.textMuted, marginTop: spacing.lg, maxWidth: 340 },
  actions: { gap: spacing.sm, marginTop: spacing.xxl, marginBottom: spacing.md },
  legal: { ...type.small, color: colors.textFaint, textAlign: 'center', marginTop: spacing.sm },
  dev: { ...type.small, color: colors.gold, textAlign: 'center' },
});

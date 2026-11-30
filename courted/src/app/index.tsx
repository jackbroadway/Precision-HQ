import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useThemeColors } from '@/lib/theme';

// Welcome screen: the first thing people see.
export default function WelcomeScreen() {
  const colors = useThemeColors();
  return (
    <Screen title="Courted" subtitle="Swipe, match, then meet on court. Your first date is a game of padel.">
      {!isSupabaseConfigured && __DEV__ ? (
        <Text style={[styles.devNote, { color: colors.textMuted }]}>
          Dev note: Supabase keys not set yet. Add them to .env and restart.
        </Text>
      ) : null}
      <Button label="Get started" onPress={() => router.push('/sign-up')} />
      <Button label="I already have an account" variant="secondary" onPress={() => router.push('/sign-up')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  devNote: { fontSize: 13 },
});

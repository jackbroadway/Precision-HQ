import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { colors, spacing, type } from '@/lib/theme';

/** Where the email login link lands. AuthProvider signs in from the URL, then we move on. */
export default function AuthCallback() {
  const { loading } = useAuth();
  if (!loading) return <Redirect href="/" />;
  return (
    <View style={styles.root}>
      <ActivityIndicator color={colors.accent} />
      <Text style={styles.text}>Signing you in…</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, backgroundColor: colors.bg },
  text: { ...type.body, color: colors.textMuted },
});

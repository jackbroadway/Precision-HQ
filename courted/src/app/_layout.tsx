import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { LevelUpModal } from '@/components/level-up-modal';
import { AuthProvider } from '@/lib/auth';
import { AppProvider } from '@/lib/store';
import { colors } from '@/lib/theme';

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.bg, card: colors.bg, primary: colors.accent, text: colors.text, border: colors.border },
};

// Root navigator. Welcome, Sign up, Onboarding and Chat are full screens;
// the (tabs) group holds Swipe, Matches and Profile with the bottom tab bar.
export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppProvider>
        <AuthProvider>
        <ThemeProvider value={theme}>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="sign-up" />
            <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
            <Stack.Screen name="(tabs)" options={{ gestureEnabled: false, animation: 'fade' }} />
            <Stack.Screen name="chat/[matchId]" />
            <Stack.Screen name="verify" />
            <Stack.Screen name="admin" />
            <Stack.Screen name="doubles/[id]" />
            <Stack.Screen name="partner" />
            <Stack.Screen name="invite-friends" />
            <Stack.Screen name="legal/[doc]" />
            <Stack.Screen name="invite/[token]" />
            <Stack.Screen name="auth-callback" options={{ animation: 'fade' }} />
          </Stack>
          <LevelUpModal />
        </ThemeProvider>
        </AuthProvider>
      </AppProvider>
    </GestureHandlerRootView>
  );
}

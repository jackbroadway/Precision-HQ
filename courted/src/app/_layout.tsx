import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

// Root navigator. Welcome, Sign up, Onboarding and Chat are full screens on a
// stack; the (tabs) group holds Swipe, Matches and Profile with a bottom tab bar.
export default function RootLayout() {
  const scheme = useColorScheme();
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="sign-up" options={{ headerShown: true, title: 'Sign up', headerBackTitle: 'Back' }} />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        <Stack.Screen name="(tabs)" options={{ gestureEnabled: false }} />
        <Stack.Screen name="chat/[matchId]" options={{ headerShown: true, title: 'Chat', headerBackTitle: 'Matches' }} />
      </Stack>
    </ThemeProvider>
  );
}

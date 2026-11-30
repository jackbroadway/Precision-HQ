import { router } from 'expo-router';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';

// Placeholder. Real version: phone number or Apple/Google sign in, plus an
// 18+ date of birth check (see CLAUDE.md, scope item 1).
export default function SignUpScreen() {
  return (
    <Screen title="Join Courted" subtitle="Sign up with your phone, Apple or Google. You need to be 18 or over.">
      <Button label="Continue with phone" onPress={() => router.replace('/onboarding')} />
      <Button label="Continue with Apple" variant="secondary" onPress={() => router.replace('/onboarding')} />
      <Button label="Continue with Google" variant="secondary" onPress={() => router.replace('/onboarding')} />
    </Screen>
  );
}

import { router } from 'expo-router';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';

// Placeholder. Real version: edit profile, photos, level, "In town until"
// date, next location, plus sign out.
export default function ProfileScreen() {
  return (
    <Screen title="Profile" subtitle="Your photos, padel level and where you're playing next.">
      <Button label="Sign out" variant="secondary" onPress={() => router.replace('/')} />
    </Screen>
  );
}

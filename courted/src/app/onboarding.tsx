import { router } from 'expo-router';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';

// Placeholder. Real version collects name, gender, who they want to meet,
// photos, bio, padel level, home clubs, availability, location and the
// "In town until" date (see CLAUDE.md, scope item 2).
export default function OnboardingScreen() {
  return (
    <Screen title="Set up your profile" subtitle="Photos, your padel level, home clubs and how long you're in town.">
      <Button label="Finish for now" onPress={() => router.replace('/swipe')} />
    </Screen>
  );
}

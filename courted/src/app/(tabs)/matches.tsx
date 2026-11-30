import { router } from 'expo-router';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';

// Placeholder. Real version lists mutual likes from Supabase (scope item 5).
export default function MatchesScreen() {
  return (
    <Screen title="Matches" subtitle="When you both swipe right, you'll find each other here.">
      <Button label="Open a test chat" variant="secondary" onPress={() => router.push('/chat/demo')} />
    </Screen>
  );
}

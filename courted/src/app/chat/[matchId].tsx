import { useLocalSearchParams } from 'expo-router';

import { Screen } from '@/components/screen';

// Placeholder. Real version: realtime chat with a "Propose a game" card,
// plus report, block and unmatch (scope items 6, 7 and 9).
export default function ChatScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  return <Screen title="Chat" subtitle={`Say hi and propose a game. (match ${matchId})`} />;
}

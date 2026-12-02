import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { BookSheet } from '@/components/chat/book-sheet';
import { GameCard } from '@/components/chat/game-card';
import { ProposeSheet } from '@/components/chat/propose-sheet';
import { Icon } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { DEMO } from '@/lib/demo';
import { success, tap } from '@/lib/haptics';
import { LOCATIONS, pairById } from '@/lib/mock-data';
import { HOUR, nextDays, startAtFor } from '@/lib/smart';
import { useApp } from '@/lib/store';
import { colors, radius, spacing, type } from '@/lib/theme';
import type { GameDraft, GameProposal, Message } from '@/types/models';

/** Group chat for a doubles match: my pair and theirs, four people. */
export default function DoublesChat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, myPairs, sendText, sendSystem, proposeGame, updateGame, markDoublesRead } = useApp();
  const dm = state.doublesMatches.find((d) => d.id === id);
  const pair = dm ? pairById(dm.pairId) : undefined;
  const mine = myPairs.find((p) => p.key === dm?.myPairKey);
  const messages = useMemo(() => state.messages[id] ?? [], [state.messages, id]);
  const [text, setText] = useState('');
  const [proposeOpen, setProposeOpen] = useState(false);
  const [bookFor, setBookFor] = useState<GameProposal | null>(null);
  const listRef = useRef<FlatList<Message>>(null);

  useEffect(() => { if (dm?.unread) markDoublesRead(dm.id); }, [dm, markDoublesRead]);

  if (!dm || !pair) {
    return (
      <SafeAreaView style={[styles.safe, styles.center]}>
        <Text style={styles.sub}>This chat is no longer available.</Text>
        <Button label="Back" variant="secondary" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  const [a, b] = pair.names;
  const partner = mine?.partnerName ?? 'your partner';
  const clubs = Array.from(new Set([pair.club, ...LOCATIONS[pair.location].clubs.map((c) => c.name)]));
  const suggestion: GameDraft = { club: pair.club, date: nextDays(7)[4], time: '10am', mode: 'doubles', friendly: false };

  // Demo only: the other pair replies.
  const later = (fn: () => void, ms: number) => { if (DEMO) setTimeout(fn, ms); };

  const send = () => {
    const t = text.trim();
    if (!t) return;
    sendText(id, t);
    setText('');
    later(() => sendText(id, `${a}: Love it, we are so in 🎾`, 'them'), 1800);
  };

  const sendGame = (g: GameDraft) => {
    const mid = proposeGame(id, { ...g, mode: 'doubles' });
    later(() => { updateGame(id, mid, { status: 'accepted' }); sendText(id, `${b}: Done, see you there! Who books?`, 'them'); success(); }, 2400);
  };

  const booked = (msg: Extract<Message, { kind: 'game' }>) => {
    updateGame(id, msg.id, { status: 'booked', bookedBy: 'me', startAt: startAtFor(msg.game.date, msg.game.time) });
    sendSystem(id, "Court booked. It's confirmed for all four of you.");
    success();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <IconButton icon="back" label="Back" onPress={() => router.back()} />
        <View style={styles.faces}>
          <Avatar name={state.me.name} photo={state.me.photos[0]} size={30} />
          <View style={styles.ov}><Avatar name={partner} photo={mine?.partnerPhoto} gradient={mine?.partnerGradient} size={30} /></View>
          <View style={styles.ov}><Avatar name={a} photo={pair.photos?.[0]} gradient={pair.gradients[0]} size={30} /></View>
          <View style={styles.ov}><Avatar name={b} photo={pair.photos?.[1]} gradient={pair.gradients[1]} size={30} /></View>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>You + {partner} vs {a} + {b}</Text>
          <Text style={styles.meta}>Double Date Doubles · {pair.club}</Text>
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListHeaderComponent={
            <View style={styles.intro}>
              <Text style={styles.introTitle}>Your doubles match</Text>
              <Text style={styles.sub}>Say hi to {a} and {b}, then propose a game for the four of you.</Text>
            </View>
          }
          renderItem={({ item }) => {
            if (item.kind === 'system') {
              return <View style={styles.system}><Icon name="bolt" size={12} color={colors.accent} /><Text style={styles.systemText}>{item.text}</Text></View>;
            }
            const me = item.from === 'me';
            if (item.kind === 'game') {
              return (
                <GameCard
                  game={item.game} fromMe={me} otherName={`${a} & ${b}`}
                  onAccept={() => updateGame(id, item.id, { status: 'accepted' })}
                  onCounter={() => setProposeOpen(true)}
                  onBook={() => { tap(); setBookFor(item.game); }}
                  onBooked={() => booked(item)}
                  onClaim={(o) => updateGame(id, item.id, { result: { claimedBy: 'me', outcome: o, claimedAt: Date.now(), state: 'confirmed' } })}
                  onResolve={(agree) => item.game.result && updateGame(id, item.id, { result: { ...item.game.result, state: agree ? 'confirmed' : 'disputed' } })}
                  onPlayAgain={() => setProposeOpen(true)}
                  onFastForward={() => updateGame(id, item.id, { startAt: Date.now() - 3 * HOUR })}
                  onInviteMate={() => {}}
                />
              );
            }
            return (
              <View style={[styles.bubble, me ? styles.mine : styles.theirs]}>
                <Text style={[styles.bubbleText, me && { color: colors.onAccent }]}>{item.text}</Text>
              </View>
            );
          }}
        />
        <View style={styles.composer}>
          <Pressable accessibilityRole="button" accessibilityLabel="Propose a game" onPress={() => { tap(); setProposeOpen(true); }} style={styles.gameBtn}>
            <Icon name="court" size={18} color={colors.onAccent} />
          </Pressable>
          <TextInput value={text} onChangeText={setText} placeholder="Message all four" placeholderTextColor={colors.textFaint} style={styles.input} multiline maxLength={1000} />
          <IconButton icon="send" label="Send" size={40} color={text.trim() ? colors.onAccent : colors.textFaint}
            background={text.trim() ? colors.accent : colors.surfaceRaised} onPress={send} />
        </View>
      </KeyboardAvoidingView>

      <ProposeSheet visible={proposeOpen} clubs={clubs} suggestion={suggestion} onSend={sendGame} onClose={() => setProposeOpen(false)} />
      <BookSheet visible={!!bookFor} game={bookFor} onClose={() => setBookFor(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  faces: { flexDirection: 'row' },
  ov: { marginLeft: -10 },
  name: { ...type.bodyStrong, color: colors.text },
  meta: { ...type.small, color: colors.textMuted },
  list: { padding: spacing.lg, gap: spacing.sm },
  intro: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
  introTitle: { ...type.heading, color: colors.text },
  sub: { ...type.body, color: colors.textMuted, textAlign: 'center' },
  system: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: spacing.sm },
  systemText: { ...type.small, color: colors.textMuted, textAlign: 'center', flexShrink: 1 },
  bubble: { maxWidth: '78%', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.lg },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.accent, borderBottomRightRadius: 6 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.surfaceRaised, borderBottomLeftRadius: 6 },
  bubbleText: { ...type.body, color: colors.text },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  gameBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  input: {
    flex: 1, minHeight: 40, maxHeight: 120, borderRadius: 20, paddingHorizontal: spacing.lg, paddingTop: 10, paddingBottom: 10,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, color: colors.text, fontSize: 16,
  },
});

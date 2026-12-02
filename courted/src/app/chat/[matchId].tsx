import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, FlatList, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Switch, Text, TextInput, View,
} from 'react-native';
import * as ExpoLinking from 'expo-linking';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { BookSheet } from '@/components/chat/book-sheet';
import { GameCard } from '@/components/chat/game-card';
import { ProposeSheet } from '@/components/chat/propose-sheet';
import { Chip } from '@/components/chip';
import { Icon, type IconName } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { Sheet } from '@/components/sheet';
import { VerifiedBadges } from '@/components/verified-badges';
import { DEMO } from '@/lib/demo';
import { success, tap } from '@/lib/haptics';
import { levelLabel, LOCATIONS, playerById } from '@/lib/mock-data';
import { compatibility, formatDay, HOUR, inTownLabel, startAtFor, suggestGame } from '@/lib/smart';
import { useApp } from '@/lib/store';
import { colors, radius, spacing, type } from '@/lib/theme';
import type { GameDraft, GameProposal, Message } from '@/types/models';

// Demo replies so the chat feels alive. Removed once real chat (Supabase Realtime) exists.
const REPLIES = ['Haha love it 😄', 'Deal. Bring your A game', 'Sounds perfect', "Can't wait, see you on court", 'Ok you are on 🎾'];
/** Random code for a demo invite link (real ones come from the server). */
const newToken = () => Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);

const REPORT_REASONS = ['Fake profile', 'Inappropriate messages', 'Harassment', 'Underage', 'Something else'];

export default function ChatScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const {
    state, sendText, sendSystem, proposeGame, updateGame, claimResult, resolveResult, markRead, unmatch, setCouplesOpen,
  } = useApp();
  const match = state.matches.find((m) => m.id === matchId);
  const player = match ? playerById(match.playerId) : undefined;
  const messages = useMemo(() => state.messages[matchId] ?? [], [state.messages, matchId]);

  const [text, setText] = useState('');
  const [proposeOpen, setProposeOpen] = useState(false);
  const [counterFor, setCounterFor] = useState<string | null>(null);
  const [bookFor, setBookFor] = useState<GameProposal | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);

  useEffect(() => { if (match?.unread) markRead(match.id); }, [match, markRead]);

  if (!match || !player) {
    return (
      <SafeAreaView style={[styles.safe, styles.center]}>
        <Text style={styles.gone}>This chat is no longer available.</Text>
        <Button label="Back to matches" variant="secondary" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  const clubs = Array.from(new Set([...player.homeClubs, ...LOCATIONS[player.location].clubs.map((c) => c.name)]));
  const suggestion = suggestGame(state.me, player);
  const { reasons } = compatibility(state.me, player);

  // Demo only: fake the other person typing and replying. Does nothing with real accounts.
  const fakeReply = (after: () => void, delay = 1600) => {
    if (!DEMO) return;
    setTimeout(() => setTyping(true), 500);
    setTimeout(() => { setTyping(false); after(); }, delay);
  };

  const send = (body = text) => {
    const t = body.trim();
    if (!t) return;
    sendText(match.id, t);
    setText('');
    fakeReply(() => sendText(match.id, REPLIES[Math.floor(Math.random() * REPLIES.length)], 'them'));
  };

  const sendGame = (g: GameDraft) => {
    if (counterFor) updateGame(match.id, counterFor, { status: 'countered' });
    setCounterFor(null);
    const id = proposeGame(match.id, g);
    fakeReply(() => {
      updateGame(match.id, id, { status: 'accepted' });
      sendText(match.id, g.mode === 'doubles' ? "I'm in! Bringing my mate, you bring yours 🙌" : "I'm in! Can you grab the court? 🙌", 'them');
      success();
    }, 2400);
  };

  const accept = (messageId: string) => {
    updateGame(match.id, messageId, { status: 'accepted' });
    success();
    sendText(match.id, "I'm in! 🎾");
    fakeReply(() => sendText(match.id, 'Amazing. Whoever books first, shout 😄', 'them'));
  };

  const booked = (msg: Extract<Message, { kind: 'game' }>) => {
    updateGame(match.id, msg.id, { status: 'booked', bookedBy: 'me', startAt: startAtFor(msg.game.date, msg.game.time) });
    success();
    sendSystem(match.id, "Court booked. It's confirmed for both of you, and we'll remind you 1 hour before.");
    if (msg.game.mode === 'doubles') {
      fakeReply(() => updateGame(match.id, msg.id, { theirMate: { status: 'joined', name: 'Chris' } }), 3500);
    }
  };

  // Bring a mate: share a join link by WhatsApp, iMessage, anything.
  // (Real accounts: the token comes from create_game_invite on the server.)
  const inviteMate = async (msg: Extract<Message, { kind: 'game' }>) => {
    const token = msg.game.myMate?.link ?? newToken();
    const link = ExpoLinking.createURL(`/invite/${token}`);
    const g = msg.game;
    try {
      const res = await Share.share({
        message: `Fancy a game? Join me for Double Date Doubles at ${g.club}, ${formatDay(g.date)} at ${g.time}. Tap to join: ${link}`,
      });
      if (res.action === Share.dismissedAction) return;
      updateGame(match.id, msg.id, { myMate: { status: 'invited', link: token } });
      fakeReply(() => updateGame(match.id, msg.id, { myMate: { status: 'joined', name: 'Sam', link: token } }), 4000);
    } catch {
      Alert.alert("Couldn't open sharing", link);
    }
  };

  const claim = (msg: Extract<Message, { kind: 'game' }>, outcome: 'won' | 'lost') => {
    claimResult(match.id, msg.id, 'me', outcome);
    // Demo: they confirm a few seconds later. Real app: they get a notification
    // and have 48 hours (with a reminder at 24) before it confirms itself.
    fakeReply(() => {
      resolveResult(match.id, msg.id, true);
      sendText(match.id, outcome === 'won' ? 'Fair play, you were too good 👏 Rematch soon!' : 'Haha good game! Same time next week? 😄', 'them');
    }, 3000);
  };

  const icebreakers = [
    `Love your answer to "${player.prompt.q.toLowerCase()}" 😄`,
    'Which club do you play at most?',
    'Fancy Double Date Doubles?',
  ];

  const toggleCouples = (open: boolean) => {
    setCouplesOpen(match.id, open);
    if (open) sendSystem(match.id, `You and ${player.name} are now a doubles pair. Find other pairs in Discover, Doubles.`);
  };

  const block = () => {
    setMenuOpen(false);
    Alert.alert(`Block ${player.name}?`, "They won't be able to see you or message you again.", [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Block', style: 'destructive', onPress: () => { unmatch(match.id, true); router.back(); } },
    ]);
  };

  const doUnmatch = () => {
    setMenuOpen(false);
    Alert.alert(`Unmatch ${player.name}?`, 'This removes the chat for both of you.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Unmatch', style: 'destructive', onPress: () => { unmatch(match.id, false); router.back(); } },
    ]);
  };

  const report = (reason: string) => {
    setReportOpen(false);
    unmatch(match.id, true);
    Alert.alert('Thanks for telling us', `We've blocked ${player.name} and our team will review the report (${reason.toLowerCase()}) within 24 hours.`, [
      { text: 'OK', onPress: () => router.back() },
    ]);
  };

  const openInstagram = () => {
    if (!player.instagram) return;
    tap();
    Linking.openURL(`https://instagram.com/${player.instagram}`).catch(() => {});
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <IconButton icon="back" label="Back" onPress={() => router.back()} />
        <Avatar name={player.name} photo={player.photos[0]} gradient={player.gradient} size={40} />
        <View style={{ flex: 1 }}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{player.name}</Text>
            <VerifiedBadges verified={player.verified} idVerified={player.idVerified} />
          </View>
          <Text style={styles.meta}>{levelLabel(player.level)} · {inTownLabel(player.inTownUntil)}</Text>
        </View>
        <IconButton icon="more" label="More options" onPress={() => setMenuOpen(true)} />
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
              <Avatar name={player.name} photo={player.photos[0]} gradient={player.gradient} size={84} ring />
              <Text style={styles.introTitle}>You matched with {player.name}</Text>
              {player.instagram ? (
                <Pressable onPress={openInstagram} style={styles.insta}>
                  <Icon name="instagram" size={14} color={colors.text} />
                  <Text style={styles.instaText}>@{player.instagram}</Text>
                </Pressable>
              ) : null}
              <View style={styles.introReasons}>
                {reasons.slice(0, 3).map((r) => <Chip key={r.text} label={r.text} />)}
              </View>
            </View>
          }
          ListFooterComponent={typing ? <Text style={styles.typing}>{player.name} is typing…</Text> : undefined}
          renderItem={({ item }) => {
            if (item.kind === 'system') {
              return (
                <View style={styles.system}>
                  <Icon name="bolt" size={12} color={colors.accent} />
                  <Text style={styles.systemText}>{item.text}</Text>
                </View>
              );
            }
            const mine = item.from === 'me';
            if (item.kind === 'game') {
              return (
                <Animated.View entering={FadeInUp.duration(250)}>
                  <GameCard
                    game={item.game}
                    fromMe={mine}
                    otherName={player.name}
                    onAccept={() => accept(item.id)}
                    onCounter={() => { setCounterFor(item.id); setProposeOpen(true); }}
                    onBook={() => { tap(); setBookFor(item.game); }}
                    onBooked={() => booked(item)}
                    onClaim={(o) => claim(item, o)}
                    onResolve={(agree) => resolveResult(match.id, item.id, agree)}
                    onPlayAgain={() => { setCounterFor(null); setProposeOpen(true); }}
                    onFastForward={() => updateGame(match.id, item.id, { startAt: Date.now() - 3 * HOUR })}
                    onInviteMate={() => inviteMate(item)}
                  />
                </Animated.View>
              );
            }
            return (
              <Animated.View entering={FadeInUp.duration(250)} style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                <Text style={[styles.bubbleText, mine && { color: colors.onAccent }]}>{item.text}</Text>
              </Animated.View>
            );
          }}
        />

        {messages.length === 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.icebreakers} keyboardShouldPersistTaps="handled">
            <Icon name="sparkles" size={14} color={colors.accent} />
            {icebreakers.map((ib) => <Chip key={ib} label={ib} onPress={() => send(ib)} />)}
          </ScrollView>
        ) : null}

        <View style={styles.composer}>
          <Pressable
            accessibilityRole="button" accessibilityLabel="Propose a game"
            onPress={() => { tap(); setCounterFor(null); setProposeOpen(true); }}
            style={styles.gameBtn}>
            <Icon name="court" size={18} color={colors.onAccent} />
          </Pressable>
          <TextInput
            value={text} onChangeText={setText} placeholder="Message" placeholderTextColor={colors.textFaint}
            style={styles.input} multiline maxLength={1000}
          />
          <IconButton icon="send" label="Send" size={40}
            color={text.trim() ? colors.onAccent : colors.textFaint}
            background={text.trim() ? colors.accent : colors.surfaceRaised}
            onPress={() => send()} />
        </View>
      </KeyboardAvoidingView>

      <ProposeSheet
        visible={proposeOpen}
        title={counterFor ? 'Suggest a new time' : 'Propose a game'}
        clubs={clubs}
        suggestion={suggestion}
        onSend={sendGame}
        onClose={() => setProposeOpen(false)}
      />

      <BookSheet visible={!!bookFor} game={bookFor} onClose={() => setBookFor(null)} />

      <Sheet visible={menuOpen} title={player.name} onClose={() => setMenuOpen(false)}>
        <View style={styles.couplesRow}>
          <Icon name="people" size={18} color={colors.accent} />
          <View style={{ flex: 1 }}>
            <Text style={styles.menuText}>Team up for doubles</Text>
            <Text style={styles.menuSub}>Play Double Date Doubles together against other pairs</Text>
          </View>
          <Switch
            value={match.couplesOpen}
            onValueChange={toggleCouples}
            trackColor={{ true: colors.accent, false: colors.surfaceRaised }}
            thumbColor="#fff"
          />
        </View>
        {player.instagram ? <MenuRow icon="instagram" label={`Instagram @${player.instagram}`} onPress={openInstagram} /> : null}
        <MenuRow icon="flag" label="Report" danger onPress={() => { setMenuOpen(false); setReportOpen(true); }} />
        <MenuRow icon="shield" label="Block" danger onPress={block} />
        <MenuRow icon="close" label="Unmatch" onPress={doUnmatch} />
      </Sheet>

      <Sheet visible={reportOpen} title={`Report ${player.name}`} onClose={() => setReportOpen(false)}>
        <Text style={styles.reportSub}>{`Reports are private. ${player.name} won't know it was you.`}</Text>
        {REPORT_REASONS.map((r) => <MenuRow key={r} label={r} onPress={() => report(r)} />)}
      </Sheet>
    </SafeAreaView>
  );
}

function MenuRow({ icon, label, danger, onPress }: { icon?: IconName; label: string; danger?: boolean; onPress: () => void }) {
  const c = danger ? colors.pass : colors.text;
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={({ pressed }) => [styles.menuRow, pressed && { opacity: 0.6 }]}>
      {icon ? <Icon name={icon} size={18} color={c} /> : null}
      <Text style={[styles.menuText, { color: c }]}>{label}</Text>
      <View style={{ marginLeft: 'auto' }}><Icon name="chevron" size={14} color={colors.textFaint} /></View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center', gap: spacing.lg, padding: spacing.xl },
  gone: { ...type.body, color: colors.textMuted },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { ...type.bodyStrong, color: colors.text, fontSize: 17 },
  meta: { ...type.small, color: colors.textMuted },
  list: { padding: spacing.lg, gap: spacing.sm },
  intro: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xl },
  introTitle: { ...type.heading, color: colors.text },
  insta: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.md, paddingVertical: 6,
    borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderStrong,
  },
  instaText: { ...type.small, color: colors.text, fontWeight: '700' },
  introReasons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm },
  system: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: spacing.xl, paddingVertical: spacing.sm },
  systemText: { ...type.small, color: colors.textMuted, textAlign: 'center', flexShrink: 1 },
  bubble: { maxWidth: '78%', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.lg },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.accent, borderBottomRightRadius: 6 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.surfaceRaised, borderBottomLeftRadius: 6 },
  bubbleText: { ...type.body, color: colors.text },
  typing: { ...type.small, color: colors.textMuted, marginTop: spacing.sm, fontStyle: 'italic' },
  icebreakers: { alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  composer: {
    flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg,
  },
  gameBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  input: {
    flex: 1, minHeight: 40, maxHeight: 120, borderRadius: 20, paddingHorizontal: spacing.lg, paddingTop: 10, paddingBottom: 10,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, color: colors.text, fontSize: 16,
  },
  reportSub: { ...type.small, color: colors.textMuted, marginBottom: spacing.sm },
  couplesRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  menuText: { ...type.bodyStrong, color: colors.text },
  menuSub: { ...type.small, color: colors.textMuted },
});

import { LinearGradient } from 'expo-linear-gradient';
import { Modal, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { formatDay, suggestGame } from '@/lib/smart';
import { colors, radius, spacing, type } from '@/lib/theme';
import type { MyProfile, Player } from '@/types/models';

type Props = {
  player: Player | null;
  me: MyProfile;
  onMessage: () => void;
  onPropose: () => void;
  onClose: () => void;
};

/** "It's a match!" with both photos, a Send a message button and a smart first game. */
export function MatchModal({ player, me, onMessage, onPropose, onClose }: Props) {
  const game = player ? suggestGame(me, player) : null;
  return (
    <Modal visible={!!player} animationType="fade" transparent onRequestClose={onClose}>
      {player && game ? (
        <View style={styles.root}>
          <LinearGradient colors={[player.gradient[1], colors.bg]} locations={[0, 0.75]} style={StyleSheet.absoluteFill} />
          <SafeAreaView style={styles.safe}>
            <Animated.View entering={FadeInDown.duration(500)} style={styles.head}>
              <Text style={styles.kicker}>{"It's a match!"}</Text>
              <Text style={styles.title}>Game, set,{'\n'}match.</Text>
              <Text style={styles.sub}>You and {player.name} both swiped right.</Text>
            </Animated.View>

            <Animated.View entering={ZoomIn.delay(200).springify()} style={styles.photos}>
              <View style={[styles.photo, styles.left]}>
                <Avatar name={me.name} photo={me.photos[0]} size={136} ring />
              </View>
              <View style={styles.ball}>
                <Icon name="heart" size={20} color={colors.onAccent} />
              </View>
              <View style={[styles.photo, styles.right]}>
                <Avatar name={player.name} photo={player.photos[0]} gradient={player.gradient} size={136} ring />
              </View>
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(400)} style={styles.suggest}>
              <View style={styles.suggestHead}>
                <Icon name="sparkles" size={14} color={colors.accent} />
                <Text style={styles.suggestLabel}>Suggested first game</Text>
              </View>
              <Text style={styles.suggestMain}>{formatDay(game.date)} at {game.time}</Text>
              <Text style={styles.suggestClub}>{game.club}</Text>
            </Animated.View>

            <View style={styles.actions}>
              <Button label="Send a message" icon="chat" onPress={onMessage} />
              <Button label="Propose this game" icon="court" variant="secondary" onPress={onPropose} />
              <Button label="Keep swiping" variant="ghost" onPress={onClose} />
            </View>
          </SafeAreaView>
        </View>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safe: { flex: 1, padding: spacing.xl, justifyContent: 'space-between' },
  head: { marginTop: spacing.xl },
  kicker: { ...type.label, color: colors.accent },
  title: { ...type.display, fontSize: 48, lineHeight: 50, color: colors.text, marginTop: spacing.sm },
  sub: { ...type.body, color: colors.textMuted, marginTop: spacing.md },
  photos: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  photo: { borderRadius: 999 },
  left: { transform: [{ rotate: '-8deg' }], marginRight: -18 },
  right: { transform: [{ rotate: '8deg' }], marginLeft: -18 },
  ball: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accent, zIndex: 2,
    alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: colors.bg,
  },
  suggest: { padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 4 },
  suggestHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  suggestLabel: { ...type.label, color: colors.accent, fontSize: 11 },
  suggestMain: { ...type.heading, color: colors.text, marginTop: 4 },
  suggestClub: { ...type.body, color: colors.textMuted },
  actions: { gap: spacing.sm },
});

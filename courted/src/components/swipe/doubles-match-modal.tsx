import { LinearGradient } from 'expo-linear-gradient';
import { Modal, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { colors, spacing, type } from '@/lib/theme';
import type { MyPair, MyProfile, Pair } from '@/types/models';

type Props = { pair: Pair | null; myPair: MyPair | null; me: MyProfile; onOpen: () => void; onClose: () => void };

/** Both pairs liked each other: four faces, straight into the group chat. */
export function DoublesMatchModal({ pair, myPair, me, onOpen, onClose }: Props) {
  return (
    <Modal visible={!!pair} animationType="fade" transparent onRequestClose={onClose}>
      {pair && myPair ? (
        <View style={styles.root}>
          <LinearGradient colors={[pair.gradients[0][1], colors.bg]} locations={[0, 0.75]} style={StyleSheet.absoluteFill} />
          <SafeAreaView style={styles.safe}>
            <Animated.View entering={FadeInDown.duration(500)}>
              <Text style={styles.kicker}>Doubles match</Text>
              <Text style={styles.title}>{"It's a\ndoubles date."}</Text>
              <Text style={styles.sub}>You and {myPair.partnerName} vs {pair.names[0]} and {pair.names[1]}. Time to pick a court.</Text>
            </Animated.View>

            <Animated.View entering={ZoomIn.delay(200).springify()} style={styles.teams}>
              <View style={styles.team}>
                <Avatar name={me.name} photo={me.photos[0]} size={76} ring />
                <View style={styles.overlap}><Avatar name={myPair.partnerName} photo={myPair.partnerPhoto} gradient={myPair.partnerGradient} size={76} ring /></View>
              </View>
              <Text style={styles.vs}>vs</Text>
              <View style={styles.team}>
                <Avatar name={pair.names[0]} photo={pair.photos?.[0]} gradient={pair.gradients[0]} size={76} ring />
                <View style={styles.overlap}><Avatar name={pair.names[1]} photo={pair.photos?.[1]} gradient={pair.gradients[1]} size={76} ring /></View>
              </View>
            </Animated.View>

            <View style={styles.actions}>
              <Button label="Open group chat" icon="chat" onPress={onOpen} />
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
  kicker: { ...type.label, color: colors.accent, marginTop: spacing.xl },
  title: { ...type.display, fontSize: 48, lineHeight: 50, color: colors.text, marginTop: spacing.sm },
  sub: { ...type.body, color: colors.textMuted, marginTop: spacing.md },
  teams: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  team: { flexDirection: 'row' },
  overlap: { marginLeft: -22 },
  vs: { ...type.heading, color: colors.accent },
  actions: { gap: spacing.sm },
});

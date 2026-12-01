import { useEffect } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { success } from '@/lib/haptics';
import { levelLabel, LEVELS } from '@/lib/mock-data';
import { useApp } from '@/lib/store';
import { colors, radius, spacing, type } from '@/lib/theme';

/** Shown anywhere in the app when a confirmed result moves you into a new band. */
export function LevelUpModal() {
  const { state, dismissLevelUp } = useApp();
  const level = state.levelUp;
  useEffect(() => { if (level) success(); }, [level]);

  return (
    <Modal visible={!!level} transparent animationType="fade" onRequestClose={dismissLevelUp}>
      {level ? (
        <View style={styles.root}>
          <Animated.View entering={ZoomIn.springify()} style={styles.card}>
            <View style={styles.medal}><Icon name="trophy" size={40} color={colors.onAccent} /></View>
            <Animated.View entering={FadeInDown.delay(150)} style={{ alignItems: 'center', gap: spacing.sm }}>
              <Text style={styles.kicker}>Level up</Text>
              <Text style={styles.title}>{`You've levelled up to ${levelLabel(level)} 🎉`}</Text>
              <Text style={styles.sub}>{LEVELS.find((l) => l.id === level)?.blurb}. Your new level shows on your profile now.</Text>
            </Animated.View>
            <View style={{ alignSelf: 'stretch', marginTop: spacing.lg }}>
              <Button label="Let's go" onPress={dismissLevelUp} />
            </View>
          </Animated.View>
        </View>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  card: {
    alignSelf: 'stretch', alignItems: 'center', gap: spacing.lg, padding: spacing.xxl, borderRadius: radius.xl,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.accent,
  },
  medal: { width: 88, height: 88, borderRadius: 44, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  kicker: { ...type.label, color: colors.accent },
  title: { ...type.title, fontSize: 26, color: colors.text, textAlign: 'center' },
  sub: { ...type.body, color: colors.textMuted, textAlign: 'center' },
});

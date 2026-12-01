import { useImperativeHandle, type Ref } from 'react';
import { StyleSheet, Text, useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { PlayerCard } from '@/components/swipe/player-card';
import { colors } from '@/lib/theme';
import type { MyProfile, Player } from '@/types/models';

export type SwipeDir = 'like' | 'pass';
export type SwipeHandle = { swipe: (dir: SwipeDir) => void };

type Props = {
  player: Player;
  me: MyProfile;
  onSwiped: (dir: SwipeDir) => void;
  ref?: Ref<SwipeHandle>;
};

/** The top card of the deck: drag it left to pass, right to like. */
export function SwipeCard({ player, me, onSwiped, ref }: Props) {
  const { width } = useWindowDimensions();
  const threshold = width * 0.28;
  const x = useSharedValue(0);
  const y = useSharedValue(0);

  const flyOut = (dir: SwipeDir, velocity = 0) => {
    'worklet';
    const target = (dir === 'like' ? 1 : -1) * width * 1.6;
    x.set(withTiming(target, { duration: Math.max(180, 320 - Math.abs(velocity) / 20) }, (done) => {
      if (done) scheduleOnRN(onSwiped, dir);
    }));
  };

  useImperativeHandle(ref, () => ({ swipe: (dir: SwipeDir) => flyOut(dir) }));

  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      x.set(e.translationX);
      y.set(e.translationY);
    },
    onDeactivate: (e) => {
      'worklet';
      if (Math.abs(e.translationX) > threshold || Math.abs(e.velocityX) > 900) {
        flyOut(e.translationX > 0 ? 'like' : 'pass', e.velocityX);
      } else {
        x.set(withSpring(0, { damping: 16 }));
        y.set(withSpring(0, { damping: 16 }));
      }
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.get() },
      { translateY: y.get() * 0.4 },
      { rotate: `${interpolate(x.get(), [-width, width], [-14, 14])}deg` },
    ],
  }));
  const likeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.get(), [20, threshold], [0, 1], Extrapolation.CLAMP),
  }));
  const passStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.get(), [-threshold, -20], [1, 0], Extrapolation.CLAMP),
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[StyleSheet.absoluteFill, cardStyle]}>
        <PlayerCard player={player} me={me} />
        <Animated.View style={[styles.stamp, styles.likeStamp, likeStyle]}>
          <Text style={[styles.stampText, { color: colors.like }]}>GAME ON</Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.passStamp, passStyle]}>
          <Text style={[styles.stampText, { color: colors.pass }]}>PASS</Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  stamp: { position: 'absolute', top: 60, paddingHorizontal: 14, paddingVertical: 6, borderWidth: 4, borderRadius: 12 },
  likeStamp: { left: 24, borderColor: colors.like, transform: [{ rotate: '-14deg' }] },
  passStamp: { right: 24, borderColor: colors.pass, transform: [{ rotate: '14deg' }] },
  stampText: { fontSize: 32, fontWeight: '900', letterSpacing: 2 },
});

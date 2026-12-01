import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/lib/theme';

type Props = { name: string; gradient?: [string, string]; size?: number; ring?: boolean };

/** Gradient initials avatar. Swapped for the real photo once uploads exist. */
export function Avatar({ name, gradient = ['#3A3F47', '#1C1F25'], size = 48, ring }: Props) {
  return (
    <View style={ring && [styles.ring, { borderRadius: size, padding: 2 }]}>
      <LinearGradient
        colors={gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
        <Text style={[styles.letter, { fontSize: size * 0.42 }]}>{name.charAt(0).toUpperCase()}</Text>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { borderWidth: 2, borderColor: colors.accent },
  circle: { alignItems: 'center', justifyContent: 'center' },
  letter: { color: '#fff', fontWeight: '800' },
});

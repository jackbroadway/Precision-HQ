import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { Photo } from '@/components/photo';
import { colors } from '@/lib/theme';

type Props = { name: string; photo?: string; gradient?: [string, string]; size?: number; ring?: boolean };

/** Round profile picture. Falls back to gradient initials when there's no photo. */
export function Avatar({ name, photo, gradient = ['#3A3F47', '#1C1F25'], size = 48, ring }: Props) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={ring && [styles.ring, { borderRadius: size, padding: 2 }]}>
      <Photo
        uri={photo}
        style={shape}
        fallback={
          <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.circle, shape]}>
            <Text style={[styles.letter, { fontSize: size * 0.42 }]}>{name.charAt(0).toUpperCase()}</Text>
          </LinearGradient>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { borderWidth: 2, borderColor: colors.accent },
  circle: { alignItems: 'center', justifyContent: 'center' },
  letter: { color: '#fff', fontWeight: '800' },
});

import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { tap } from '@/lib/haptics';
import { colors, radius, spacing } from '@/lib/theme';

export const MAX_PHOTOS = 6;

type Props = { photos: string[]; onChange: (photos: string[]) => void };

/**
 * Up to 6 photos. The first one is your main photo.
 * For now photos stay on the phone; the backend step uploads them to
 * Supabase Storage (private bucket, only served to people allowed to see you).
 */
export function PhotoGrid({ photos, onChange }: Props) {
  const add = async () => {
    tap();
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 5],
      quality: 0.8,
    });
    if (!res.canceled && res.assets[0]) onChange([...photos, res.assets[0].uri].slice(0, MAX_PHOTOS));
  };

  const manage = (i: number) => {
    tap();
    const buttons = [
      ...(i > 0 ? [{ text: 'Make main photo', onPress: () => onChange([photos[i], ...photos.filter((_, j) => j !== i)]) }] : []),
      { text: 'Remove', style: 'destructive' as const, onPress: () => onChange(photos.filter((_, j) => j !== i)) },
      { text: 'Cancel', style: 'cancel' as const },
    ];
    Alert.alert('Photo', undefined, buttons);
  };

  return (
    <View style={styles.grid}>
      {Array.from({ length: MAX_PHOTOS }, (_, i) => {
        const uri = photos[i];
        const isNext = i === photos.length;
        return (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={uri ? `Photo ${i + 1}` : 'Add photo'}
            onPress={() => (uri ? manage(i) : isNext ? add() : undefined)}
            style={[styles.slot, i === 0 && styles.main, !uri && styles.empty]}>
            {uri ? (
              <>
                <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
                {i === 0 ? <View style={styles.badge}><Text style={styles.badgeText}>Main</Text></View> : null}
              </>
            ) : (
              <View style={[styles.plus, isNext && styles.plusActive]}>
                <Icon name="plus" size={16} color={isNext ? colors.onAccent : colors.textFaint} />
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  slot: {
    width: '31.5%', aspectRatio: 4 / 5, borderRadius: radius.md, overflow: 'hidden',
    backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center',
  },
  main: { borderWidth: 2, borderColor: colors.accent },
  empty: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong },
  plus: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  plusActive: { backgroundColor: colors.accent },
  badge: { position: 'absolute', left: 6, bottom: 6, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: colors.accent },
  badgeText: { fontSize: 11, fontWeight: '800', color: colors.onAccent },
});

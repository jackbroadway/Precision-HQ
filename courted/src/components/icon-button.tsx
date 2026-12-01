import { Pressable, StyleSheet } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { tap } from '@/lib/haptics';
import { colors } from '@/lib/theme';

type Props = {
  icon: IconName;
  onPress: () => void;
  size?: number;
  color?: string;
  background?: string;
  label: string;
};

export function IconButton({ icon, onPress, size = 44, color = colors.text, background = colors.surfaceRaised, label }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [
        styles.base,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: background },
        pressed && { transform: [{ scale: 0.92 }], opacity: 0.85 },
      ]}>
      <Icon name={icon} size={size * 0.42} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
});

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { select } from '@/lib/haptics';
import { colors, radius, spacing } from '@/lib/theme';

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  tone?: 'default' | 'glass' | 'accent';
};

/** Pill used for options (tappable) and for tags (not tappable). */
export function Chip({ label, selected, onPress, icon, tone = 'default' }: Props) {
  const active = selected || tone === 'accent';
  const fg = active ? colors.onAccent : colors.text;
  const body = (
    <View
      style={[
        styles.chip,
        tone === 'glass' && styles.glass,
        active && { backgroundColor: colors.accent, borderColor: colors.accent },
      ]}>
      {icon ? <Icon name={icon} size={13} color={fg} /> : null}
      <Text style={[styles.text, { color: fg }]}>{label}</Text>
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => { select(); onPress(); }}
      style={({ pressed }) => pressed && { opacity: 0.8 }}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
  },
  glass: { backgroundColor: 'rgba(0,0,0,0.35)', borderColor: 'rgba(255,255,255,0.18)' },
  text: { fontSize: 14, fontWeight: '600' },
});

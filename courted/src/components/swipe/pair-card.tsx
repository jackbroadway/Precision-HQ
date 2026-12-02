import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { Icon } from '@/components/icon';
import { Photo } from '@/components/photo';
import { levelLabel } from '@/lib/mock-data';
import { colors, radius, spacing } from '@/lib/theme';
import type { Pair } from '@/types/models';

/** A card in the Doubles deck: two people, side by side. */
export function PairCard({ pair, onOpen }: { pair: Pair; onOpen?: () => void }) {
  const [a, b] = pair.names;
  return (
    <View style={styles.card}>
      <View style={styles.halves}>
        {[0, 1].map((i) => (
          <View key={i} style={styles.half}>
            <Photo
              uri={pair.photos?.[i]}
              style={StyleSheet.absoluteFill}
              fallback={
                <>
                  <LinearGradient colors={pair.gradients[i]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
                  <Text style={styles.watermark}>{pair.names[i].charAt(0)}</Text>
                </>
              }
            />
          </View>
        ))}
      </View>
      <View style={styles.vs}><Icon name="court" size={18} color={colors.onAccent} /></View>
      <LinearGradient colors={['transparent', 'rgba(0,0,0,0.6)', 'rgba(0,0,0,0.94)']} locations={[0.25, 0.55, 1]} style={StyleSheet.absoluteFill} />

      <View style={styles.top}>
        <Chip tone="glass" icon={pair.kind === 'couple' ? 'heart' : 'sparkles'} label={pair.kind === 'couple' ? 'Couple' : 'Matched here'} />
        {pair.verified ? <Chip tone="glass" icon="verified" label="Both verified" /> : null}
      </View>

      <View style={styles.bottom}>
        <Text style={styles.names}>{a} & {b}</Text>
        <Text style={styles.meta}>{pair.ages[0]} and {pair.ages[1]}  ·  {pair.distanceMi} {pair.distanceMi === 1 ? 'mile' : 'miles'} away</Text>
        <View style={styles.tags}>
          <Chip tone="accent" icon="level" label={pair.levels[0] === pair.levels[1] ? `Both ${levelLabel(pair.levels[0])}` : `${levelLabel(pair.levels[0])} + ${levelLabel(pair.levels[1])}`} />
          <Chip tone="glass" icon="court" label={pair.club} />
        </View>
        <View style={styles.line}>
          <Icon name="clock" size={14} color="rgba(255,255,255,0.75)" />
          <Text style={styles.lineText}>{pair.availability}</Text>
        </View>
        <Text style={styles.note} numberOfLines={2}>“{pair.note}”</Text>
      </View>
      {onOpen ? (
        <Pressable style={StyleSheet.absoluteFill} onPress={onOpen} accessibilityRole="button" accessibilityLabel={`See ${pair.names[0]} and ${pair.names[1]}'s photos`} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  halves: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, flexDirection: 'row' },
  half: { flex: 1, alignItems: 'center', paddingTop: '18%', overflow: 'hidden' },
  watermark: { fontSize: 180, fontWeight: '900', color: 'rgba(255,255,255,0.16)' },
  vs: {
    position: 'absolute', top: '30%', alignSelf: 'center', width: 44, height: 44, borderRadius: 22, zIndex: 2,
    backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: colors.bg,
  },
  top: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, padding: spacing.lg },
  bottom: { marginTop: 'auto', padding: spacing.xl, gap: spacing.sm },
  names: { color: '#fff', fontSize: 32, fontWeight: '800', letterSpacing: -0.8 },
  meta: { color: 'rgba(255,255,255,0.75)', fontSize: 15, fontWeight: '500' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  lineText: { color: '#fff', fontSize: 14, fontWeight: '500' },
  note: { color: '#fff', fontSize: 16, fontWeight: '600', lineHeight: 21, marginTop: spacing.xs },
});

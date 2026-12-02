import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { Icon, type IconName } from '@/components/icon';
import { levelLabel } from '@/lib/mock-data';
import { compatibility, inTownLabel, type Reason } from '@/lib/smart';
import { colors, radius, spacing } from '@/lib/theme';
import type { MyProfile, Player } from '@/types/models';

const REASON_ICON: Record<Reason['icon'], IconName> = {
  level: 'level',
  club: 'court',
  time: 'clock',
  town: 'plane',
};

export function PlayerCard({ player, me }: { player: Player; me: MyProfile }) {
  const { score, reasons } = compatibility(me, player);
  const [photo, setPhoto] = useState(0);
  const photos = player.photos;
  return (
    <View style={styles.card}>
      {photos.length > 0 ? (
        <Image source={{ uri: photos[photo] }} style={StyleSheet.absoluteFill} contentFit="cover" transition={120} />
      ) : (
        <>
          <LinearGradient colors={player.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <Text style={styles.watermark} numberOfLines={1}>{player.name.charAt(0)}</Text>
        </>
      )}
      {photos.length > 1 ? (
        <>
          <View style={styles.bars}>
            {photos.map((_, i) => <View key={i} style={[styles.bar, i === photo && styles.barOn]} />)}
          </View>
          <View style={styles.tapZones}>
            <Pressable style={{ flex: 1 }} onPress={() => setPhoto((i) => Math.max(0, i - 1))} accessibilityLabel="Previous photo" />
            <Pressable style={{ flex: 1 }} onPress={() => setPhoto((i) => Math.min(photos.length - 1, i + 1))} accessibilityLabel="Next photo" />
          </View>
        </>
      ) : null}
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.55)', 'rgba(0,0,0,0.92)']}
        locations={[0.2, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.top}>
        <View style={styles.topLeft}>
          <Chip tone="glass" icon="plane" label={inTownLabel(player.inTownUntil)} />
          {player.idVerified ? <Chip tone="glass" icon="idcard" label="ID verified" />
            : player.verified ? <Chip tone="glass" icon="verified" label="Verified" /> : null}
        </View>
        <View style={styles.score}>
          <Text style={styles.scoreNum}>{score}%</Text>
          <Text style={styles.scoreLabel}>fit</Text>
        </View>
      </View>

      <View style={styles.bottom}>
        <View style={styles.nameRow}>
          <Text style={styles.name}>{player.name}</Text>
          <Text style={styles.age}>{player.age}</Text>
        </View>
        <Text style={styles.meta}>
          {player.from}  ·  {player.distanceMi} {player.distanceMi === 1 ? 'mile' : 'miles'} away
        </Text>

        <View style={styles.tags}>
          <Chip tone="accent" icon="level" label={levelLabel(player.level)} />
          {player.homeClubs.slice(0, 1).map((c) => (
            <Chip key={c} tone="glass" icon="court" label={c} />
          ))}
        </View>

        {reasons.length > 0 ? (
          <View style={styles.reasons}>
            <View style={styles.reasonsHead}>
              <Icon name="sparkles" size={13} color={colors.accent} />
              <Text style={styles.reasonsTitle}>Why you two</Text>
            </View>
            {reasons.slice(0, 3).map((r) => (
              <View key={r.text} style={styles.reason}>
                <Icon name={REASON_ICON[r.icon]} size={13} color="rgba(255,255,255,0.75)" />
                <Text style={styles.reasonText}>{r.text}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <Text style={styles.promptQ}>{player.prompt.q}</Text>
        <Text style={styles.promptA} numberOfLines={2}>{player.prompt.a}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  watermark: {
    position: 'absolute', top: '6%', alignSelf: 'center',
    fontSize: 280, fontWeight: '900', color: 'rgba(255,255,255,0.14)', letterSpacing: -10,
  },
  bars: { position: 'absolute', top: 8, left: 12, right: 12, flexDirection: 'row', gap: 4, zIndex: 2 },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)' },
  barOn: { backgroundColor: '#fff' },
  tapZones: { position: 'absolute', top: 0, left: 0, right: 0, height: '55%', flexDirection: 'row' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: spacing.lg },
  topLeft: { gap: spacing.sm, alignItems: 'flex-start' },
  score: {
    alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderRadius: radius.md, backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)',
  },
  scoreNum: { color: colors.accent, fontSize: 18, fontWeight: '800' },
  scoreLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  bottom: { marginTop: 'auto', padding: spacing.xl, gap: spacing.sm },
  nameRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  name: { color: '#fff', fontSize: 36, fontWeight: '800', letterSpacing: -1 },
  age: { color: 'rgba(255,255,255,0.85)', fontSize: 28, fontWeight: '400' },
  meta: { color: 'rgba(255,255,255,0.75)', fontSize: 15, fontWeight: '500' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  reasons: {
    marginTop: spacing.sm, padding: spacing.md, gap: 6, borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
  },
  reasonsHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  reasonsTitle: { color: colors.accent, fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
  reason: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  reasonText: { color: '#fff', fontSize: 14, fontWeight: '500' },
  promptQ: { color: 'rgba(255,255,255,0.6)', fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginTop: spacing.sm },
  promptA: { color: '#fff', fontSize: 17, fontWeight: '600', lineHeight: 22 },
});

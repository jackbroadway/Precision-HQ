import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { colors, radius } from '@/lib/theme';

type Props = { verified: boolean; idVerified: boolean; size?: number; labels?: boolean };

/**
 * Blue tick = selfie verified. Gold ID badge = ID verified.
 * Both are set by the server only, after the verification provider confirms.
 */
export function VerifiedBadges({ verified, idVerified, size = 14, labels }: Props) {
  if (!verified && !idVerified) return null;
  return (
    <View style={styles.row}>
      {verified ? (
        labels ? (
          <View style={[styles.pill, { borderColor: 'rgba(59,167,255,0.4)' }]}>
            <Icon name="verified" size={size} color={colors.tick} />
            <Text style={[styles.label, { color: colors.tick }]}>Verified</Text>
          </View>
        ) : (
          <Icon name="verified" size={size} color={colors.tick} />
        )
      ) : null}
      {idVerified ? (
        labels ? (
          <View style={[styles.pill, { borderColor: 'rgba(245,196,81,0.45)' }]}>
            <Icon name="idcard" size={size} color={colors.gold} />
            <Text style={[styles.label, { color: colors.gold }]}>ID verified</Text>
          </View>
        ) : (
          <Icon name="idcard" size={size} color={colors.gold} />
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, borderWidth: 1 },
  label: { fontSize: 12, fontWeight: '700' },
});

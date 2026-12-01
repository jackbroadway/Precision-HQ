import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { Sheet } from '@/components/sheet';
import { tap } from '@/lib/haptics';
import { clubByName } from '@/lib/mock-data';
import { formatDay } from '@/lib/smart';
import { colors, radius, spacing, type } from '@/lib/theme';
import type { GameProposal } from '@/types/models';

type Props = { visible: boolean; game: GameProposal | null; onClose: () => void };

/**
 * "Book this court": opens however the club takes bookings
 * (Playtomic, website, WhatsApp with a ready made message, or a phone call).
 */
export function BookSheet({ visible, game, onClose }: Props) {
  const club = game ? clubByName(game.club) : undefined;
  if (!game) return null;

  const players = game.mode === 'doubles' ? 4 : 2;
  const message = `Hi! I'd like to book a padel court on ${formatDay(game.date)} at ${game.time} for ${players} players. Is that available?`;

  const open = async (url: string) => {
    tap();
    try {
      await Linking.openURL(url);
      onClose();
    } catch {
      Alert.alert("Couldn't open that", 'Try another way to book, or call the club.');
    }
  };

  const options: { icon: IconName; title: string; sub: string; url: string; color: string }[] = [];
  if (club?.playtomic) options.push({ icon: 'court', title: 'Book on Playtomic', sub: 'See live court times', url: club.playtomic, color: '#2E7DF6' });
  if (club?.whatsapp) options.push({
    icon: 'whatsapp', title: 'Message on WhatsApp', sub: 'We wrote the message for you',
    url: `https://wa.me/${club.whatsapp}?text=${encodeURIComponent(message)}`, color: '#25D366',
  });
  if (club?.website) options.push({ icon: 'link', title: 'Club website', sub: 'Book online', url: club.website, color: colors.text });
  if (club?.phone) options.push({ icon: 'phone', title: 'Call the club', sub: `+${club.phone}`, url: `tel:+${club.phone}`, color: colors.text });

  return (
    <Sheet visible={visible} title="Book this court" onClose={onClose}>
      <View style={styles.summary}>
        <Text style={styles.club}>{game.club}</Text>
        <Text style={styles.when}>
          {formatDay(game.date)} · {game.time} · {players} players{club ? ` · ${club.area}` : ''}
        </Text>
      </View>
      {options.length === 0 ? (
        <Text style={styles.none}>{"This club hasn't added booking details yet. Pop in or ask your match."}</Text>
      ) : (
        options.map((o) => (
          <Pressable key={o.title} onPress={() => open(o.url)} style={({ pressed }) => [styles.option, pressed && { opacity: 0.7 }]}>
            <View style={[styles.optIcon, { backgroundColor: o.color === colors.text ? colors.surfaceRaised : o.color }]}>
              <Icon name={o.icon} size={18} color={o.color === colors.text ? colors.text : '#fff'} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.optTitle}>{o.title}</Text>
              <Text style={styles.optSub}>{o.sub}</Text>
            </View>
            <Icon name="chevron" size={14} color={colors.textFaint} />
          </Pressable>
        ))
      )}
      <Text style={styles.note}>{"Once it's booked, come back and tap I booked it so it's confirmed for both of you."}</Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  summary: { padding: spacing.lg, borderRadius: radius.md, backgroundColor: colors.surfaceRaised, marginBottom: spacing.md },
  club: { ...type.bodyStrong, color: colors.text },
  when: { ...type.small, color: colors.textMuted, marginTop: 2 },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  optIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  optTitle: { ...type.bodyStrong, color: colors.text },
  optSub: { ...type.small, color: colors.textMuted },
  none: { ...type.body, color: colors.textMuted },
  note: { ...type.small, color: colors.textFaint, marginTop: spacing.md },
});

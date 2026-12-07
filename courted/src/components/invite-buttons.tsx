import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { inviteFromContacts } from '@/lib/contacts';
import { tap } from '@/lib/haptics';
import { shareAnywhere, shareTelegram, shareWhatsApp } from '@/lib/share';
import { colors, spacing, type } from '@/lib/theme';

type Props = {
  /** The invite text, personalised with the friend's first name when picked from contacts. */
  message: (firstName: string) => string;
  link: string;
  onSent: () => void;
};

/**
 * Send an invite through any app. Everything goes over data (WhatsApp,
 * Snapchat, Instagram, Telegram...), never SMS, so nobody abroad pays
 * international text charges.
 */
export function InviteButtons({ message, link, onSent }: Props) {
  const done = (sent: boolean) => { if (sent) onSent(); };
  const generic = message('there');

  return (
    <View style={styles.wrap}>
      <Button label="Share invite" icon="send" onPress={async () => { tap(); done(await shareAnywhere(generic, link)); }} />
      <Text style={styles.hint}>Pick WhatsApp, Snapchat, Instagram, Telegram or any app.</Text>
      <View style={styles.row}>
        <View style={styles.cell}>
          <Button size="md" variant="secondary" label="WhatsApp" icon="whatsapp" onPress={async () => done(await shareWhatsApp(generic))} />
        </View>
        <View style={styles.cell}>
          <Button size="md" variant="secondary" label="Telegram" icon="send" onPress={async () => done(await shareTelegram(generic, link))} />
        </View>
      </View>
      <Button size="md" variant="ghost" label="Pick a contact (sends on WhatsApp)" icon="person" onPress={async () => done(await inviteFromContacts(message))} />
      <Text style={styles.note}>Sent over data, never as a text, so no international charges. We never upload your contacts.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  hint: { ...type.small, color: colors.textMuted, textAlign: 'center' },
  row: { flexDirection: 'row', gap: spacing.sm },
  cell: { flex: 1 },
  note: { ...type.small, color: colors.textFaint, textAlign: 'center' },
});

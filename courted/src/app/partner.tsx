import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { Alert, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { APP_NAME } from '@/lib/brand';
import { inviteFromContacts } from '@/lib/contacts';
import { DEMO } from '@/lib/demo';
import { success } from '@/lib/haptics';
import { useApp } from '@/lib/store';
import { colors, radius, spacing, type } from '@/lib/theme';

/**
 * Real couples link their accounts to play doubles together.
 * (Real accounts: the link token comes from create_partner_invite on the server
 * and works once.) Linking makes you both a couple: hidden from singles.
 */
export default function PartnerScreen() {
  const { state, setPartner, updateMe } = useApp();
  const partner = state.partner;
  const link = Linking.createURL('/partner-join/demo');
  const message = (name: string) =>
    `Hey ${name}! Join me on ${APP_NAME} so we can play Double Date Doubles together. Link up here: ${link}`;

  const afterSend = () => {
    setPartner({ status: 'invited' });
    // Demo only: partner joins a few seconds later.
    if (DEMO) setTimeout(() => { setPartner({ status: 'linked', name: 'Jess' }); success(); }, 4000);
  };

  const share = async () => {
    const res = await Share.share({ message: message('you') }).catch(() => null);
    if (res && res.action !== Share.dismissedAction) afterSend();
  };

  const pick = async () => { if (await inviteFromContacts(message)) afterSend(); };

  const unlink = () =>
    Alert.alert('Unlink your partner?', "You'll both go back to being single on the app and your pair is removed from Doubles.", [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Unlink', style: 'destructive', onPress: () => { setPartner(null); updateMe({ relationship: 'single' }); } },
    ]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}><IconButton icon="back" label="Back" onPress={() => router.back()} /></View>
      <View style={styles.body}>
        <View style={styles.badge}><Icon name="heart" size={28} color={colors.onAccent} /></View>
        <Text style={styles.title}>{partner?.status === 'linked' ? `You and ${partner.name}` : 'Link your partner'}</Text>

        {partner?.status === 'linked' ? (
          <>
            <View style={styles.card}>
              <View style={styles.row}>
                <Avatar name={state.me.name} photo={state.me.photos[0]} size={56} ring />
                <View style={{ marginLeft: -16 }}><Avatar name={partner.name ?? 'P'} size={56} ring /></View>
                <Text style={styles.cardText}>{"You're linked. Swipe on other pairs in Discover, Doubles."}</Text>
              </View>
            </View>
            <Button label="Find a pair to play" icon="people" onPress={() => router.replace('/swipe')} />
            <Button label="Unlink" variant="ghost" onPress={unlink} />
          </>
        ) : (
          <>
            <Text style={styles.sub}>
              Here as a couple? Link accounts to play Double Date Doubles together against other pairs. Couples are hidden from singles.
            </Text>
            {partner?.status === 'invited' ? (
              <View style={styles.waiting}><Icon name="clock" size={16} color={colors.gold} /><Text style={styles.waitingText}>Invite sent. Waiting for your partner to join.</Text></View>
            ) : null}
            <Button label="Pick from contacts" icon="person" onPress={pick} />
            <Button label="Share link" variant="secondary" icon="send" onPress={share} />
            <View style={styles.privacy}>
              <Icon name="lock" size={14} color={colors.textMuted} />
              <Text style={styles.privacyText}>We only use the contact you pick to open WhatsApp or a text. We never upload your contacts.</Text>
            </View>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  top: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm },
  body: { flex: 1, padding: spacing.xl, gap: spacing.md },
  badge: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  title: { ...type.title, color: colors.text },
  sub: { ...type.body, color: colors.textMuted, marginBottom: spacing.sm },
  card: { padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  cardText: { ...type.body, color: colors.text, flex: 1, marginLeft: spacing.sm },
  waiting: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: 'rgba(245,196,81,0.1)' },
  waitingText: { ...type.small, color: colors.gold, flex: 1 },
  privacy: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  privacyText: { ...type.small, color: colors.textMuted, flex: 1 },
});

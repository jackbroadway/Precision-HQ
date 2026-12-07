// Invite someone from your phone's contacts.
// Privacy: the system picker shows your contacts; we only read the ONE person
// you choose, use it to open WhatsApp, and never store or upload it.

import { Contact } from 'expo-contacts';
import { Alert, Linking } from 'react-native';

/** Opens the contact picker, then WhatsApp to that person with the message ready to send. */
export async function inviteFromContacts(message: (firstName: string) => string): Promise<boolean> {
  let picked: Contact | null = null;
  try {
    picked = await Contact.presentPicker();
  } catch {
    Alert.alert("Couldn't open your contacts", 'You can share your link instead.');
    return false;
  }
  if (!picked) return false;

  const [first, phones] = await Promise.all([
    picked.getGivenName().catch(() => ''),
    picked.getPhones().catch(() => []),
  ]);
  const number = phones.find((p) => p.number)?.number ?? '';
  const digits = number.replace(/[^\d+]/g, '');
  const text = message(first || 'there');

  if (!digits) {
    Alert.alert('No phone number', `${first || 'That contact'} has no phone number saved. Try sharing your link instead.`);
    return false;
  }

  // Always WhatsApp (free over data): no text messages, so no international charges abroad.
  try {
    await Linking.openURL(`https://wa.me/${digits.replace('+', '')}?text=${encodeURIComponent(text)}`);
    return true;
  } catch {
    Alert.alert("Couldn't open WhatsApp", 'Try Share invite instead and pick any app.');
    return false;
  }
}

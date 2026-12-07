// Sending invites through any app (WhatsApp, Snapchat, Instagram, Telegram...).
// Uses data, not SMS, so nobody pays international text charges abroad.

import { Alert, Linking, Platform, Share } from 'react-native';

/** Opens the phone's share menu so people can pick any app. Returns true if they sent it. */
export async function shareAnywhere(message: string, link: string): Promise<boolean> {
  try {
    // iOS: passing the link separately gives apps like Snapchat and iMessage a proper link preview.
    const res = await Share.share(Platform.OS === 'ios' ? { message, url: link } : { message: `${message}` });
    return res.action !== Share.dismissedAction;
  } catch {
    Alert.alert("Couldn't open sharing", link);
    return false;
  }
}

/** Straight into WhatsApp with the message written; they pick the chat. */
export async function shareWhatsApp(message: string): Promise<boolean> {
  try {
    await Linking.openURL(`https://wa.me/?text=${encodeURIComponent(message)}`);
    return true;
  } catch {
    return false;
  }
}

/** Straight into Telegram with the link and message; they pick the chat. */
export async function shareTelegram(message: string, link: string): Promise<boolean> {
  try {
    await Linking.openURL(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(message)}`);
    return true;
  } catch {
    return false;
  }
}

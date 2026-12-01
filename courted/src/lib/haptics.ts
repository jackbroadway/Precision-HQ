import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const ok = Platform.OS === 'ios' || Platform.OS === 'android';

export const tap = () => { if (ok) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
export const thud = () => { if (ok) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); };
export const select = () => { if (ok) Haptics.selectionAsync().catch(() => {}); };
export const success = () => { if (ok) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); };
export const warn = () => { if (ok) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}); };

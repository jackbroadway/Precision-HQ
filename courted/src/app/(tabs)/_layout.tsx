import { NativeTabs } from 'expo-router/native-tabs';

import { useApp } from '@/lib/store';
import { colors } from '@/lib/theme';

// Bottom tab bar: Swipe, Matches, Profile.
// Icons use SF Symbols on iPhone (sf) and Material Symbols on Android (md).
export default function TabsLayout() {
  const { state } = useApp();
  const unread = state.matches.filter((m) => m.unread).length;
  return (
    <NativeTabs
      backgroundColor={colors.bg}
      tintColor={colors.accent}
      indicatorColor={colors.surfaceRaised}
      iconColor={{ default: colors.textMuted, selected: colors.accent }}
      labelStyle={{ default: { color: colors.textMuted }, selected: { color: colors.text } }}>
      <NativeTabs.Trigger name="swipe">
        <NativeTabs.Trigger.Label>Discover</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'flame', selected: 'flame.fill' }} md="local_fire_department" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="matches">
        <NativeTabs.Trigger.Label>Matches</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'bubble.left.and.bubble.right', selected: 'bubble.left.and.bubble.right.fill' }} md="forum" />
        {unread > 0 ? <NativeTabs.Trigger.Badge>{String(unread)}</NativeTabs.Trigger.Badge> : null}
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'person', selected: 'person.fill' }} md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

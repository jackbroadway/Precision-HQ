import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';

import { colors } from '@/lib/theme';

type SymbolName = ComponentProps<typeof SymbolView>['name'];

// One name per icon, mapped to SF Symbols (iPhone) and Material Symbols (Android).
const ICONS = {
  flame: { ios: 'flame.fill', android: 'local_fire_department' },
  heart: { ios: 'heart.fill', android: 'favorite' },
  close: { ios: 'xmark', android: 'close' },
  chat: { ios: 'bubble.left.and.bubble.right.fill', android: 'forum' },
  person: { ios: 'person.fill', android: 'person' },
  people: { ios: 'person.2.fill', android: 'group' },
  filter: { ios: 'slider.horizontal.3', android: 'tune' },
  pin: { ios: 'mappin.and.ellipse', android: 'location_on' },
  verified: { ios: 'checkmark.seal.fill', android: 'verified' },
  calendar: { ios: 'calendar', android: 'calendar_month' },
  clock: { ios: 'clock.fill', android: 'schedule' },
  court: { ios: 'sportscourt.fill', android: 'sports_tennis' },
  send: { ios: 'arrow.up', android: 'arrow_upward' },
  more: { ios: 'ellipsis', android: 'more_horiz' },
  back: { ios: 'chevron.left', android: 'arrow_back' },
  chevron: { ios: 'chevron.right', android: 'chevron_right' },
  plane: { ios: 'airplane', android: 'flight' },
  shield: { ios: 'checkmark.shield.fill', android: 'verified_user' },
  bell: { ios: 'bell.fill', android: 'notifications' },
  sparkles: { ios: 'sparkles', android: 'auto_awesome' },
  level: { ios: 'chart.bar.fill', android: 'bar_chart' },
  logout: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout' },
  flag: { ios: 'flag.fill', android: 'flag' },
  phone: { ios: 'phone.fill', android: 'call' },
  check: { ios: 'checkmark', android: 'check' },
  globe: { ios: 'globe', android: 'public' },
  edit: { ios: 'pencil', android: 'edit' },
  undo: { ios: 'arrow.counterclockwise', android: 'refresh' },
  rewind: { ios: 'arrow.uturn.backward', android: 'undo' },
  plus: { ios: 'plus', android: 'add' },
  instagram: { ios: 'camera.fill', android: 'photo_camera' },
  whatsapp: { ios: 'message.fill', android: 'chat' },
  link: { ios: 'safari.fill', android: 'language' },
  trophy: { ios: 'trophy.fill', android: 'emoji_events' },
  minus: { ios: 'minus', android: 'remove' },
  repeat: { ios: 'arrow.triangle.2.circlepath', android: 'replay' },
  bolt: { ios: 'bolt.fill', android: 'bolt' },
  idcard: { ios: 'person.text.rectangle.fill', android: 'badge' },
  camera: { ios: 'camera.fill', android: 'photo_camera' },
  lock: { ios: 'lock.fill', android: 'lock' },
} as const satisfies Record<string, SymbolName>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20, color = colors.text }: { name: IconName; size?: number; color?: string }) {
  return <SymbolView name={ICONS[name]} size={size} tintColor={color} />;
}

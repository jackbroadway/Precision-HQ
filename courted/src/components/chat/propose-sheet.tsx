import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Icon } from '@/components/icon';
import { SectionLabel } from '@/components/screen';
import { Sheet } from '@/components/sheet';
import { select } from '@/lib/haptics';
import { formatDay, nextDays } from '@/lib/smart';
import { colors, radius, spacing, type } from '@/lib/theme';
import type { GameDraft } from '@/types/models';

const TIMES = ['7am', '8am', '10am', '3pm', '5pm', '6pm', '7pm', '8pm'];

type Draft = GameDraft;
type Props = {
  visible: boolean;
  clubs: string[];
  suggestion: Draft;
  title?: string;
  onSend: (g: Draft) => void;
  onClose: () => void;
};

// Mounted only while open, so every opening starts from the fresh suggestion.
export function ProposeSheet(props: Props) {
  return props.visible ? <ProposeSheetOpen {...props} /> : null;
}

function ProposeSheetOpen({ visible, clubs, suggestion, title = 'Propose a game', onSend, onClose }: Props) {
  const [g, setG] = useState(suggestion);

  const days = nextDays(10);
  const dayOptions = days.includes(g.date) ? days : [g.date, ...days];
  const isSuggested =
    g.club === suggestion.club && g.date === suggestion.date && g.time === suggestion.time;

  return (
    <Sheet
      visible={visible}
      title={title}
      onClose={onClose}
      footer={<Button label="Send invite" icon="send" onPress={() => { onSend(g); onClose(); }} />}>
      {isSuggested ? (
        <View style={styles.smart}>
          <Icon name="sparkles" size={14} color={colors.accent} />
          <Text style={styles.smartText}>Picked a club you share and a time you are both free</Text>
        </View>
      ) : null}

      <SectionLabel>How are we playing?</SectionLabel>
      <View style={styles.modes}>
        <ModeCard
          active={g.mode === 'solo'}
          title="Just us"
          sub="Classic first date, 1 v 1 rally or join a game"
          icon="people"
          onPress={() => setG({ ...g, mode: 'solo' })}
        />
        <ModeCard
          active={g.mode === 'doubles'}
          title="Double Date Doubles"
          sub="Each of you brings a mate, mixed doubles"
          icon="court"
          onPress={() => setG({ ...g, mode: 'doubles' })}
        />
      </View>

      <SectionLabel>Club</SectionLabel>
      <View style={styles.wrap}>
        {clubs.map((c) => (
          <Chip key={c} label={c} selected={g.club === c} onPress={() => setG({ ...g, club: c })} />
        ))}
      </View>

      <SectionLabel>Day</SectionLabel>
      <View style={styles.wrap}>
        {dayOptions.map((d) => (
          <Chip key={d} label={formatDay(d)} selected={g.date === d} onPress={() => setG({ ...g, date: d })} />
        ))}
      </View>

      <SectionLabel>Time</SectionLabel>
      <View style={styles.wrap}>
        {TIMES.map((t) => (
          <Chip key={t} label={t} selected={g.time === t} onPress={() => setG({ ...g, time: t })} />
        ))}
      </View>

      <View style={styles.switchRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.switchTitle}>Count towards our levels</Text>
          <Text style={styles.switchSub}>Turn off for a friendly, no score kept</Text>
        </View>
        <Switch
          value={!g.friendly}
          onValueChange={(v) => setG({ ...g, friendly: !v })}
          trackColor={{ true: colors.accent, false: colors.surfaceRaised }}
          thumbColor="#fff"
        />
      </View>
    </Sheet>
  );
}

function ModeCard({ active, title, sub, icon, onPress }: {
  active: boolean; title: string; sub: string; icon: 'people' | 'court'; onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={() => { select(); onPress(); }}
      style={[styles.mode, active && styles.modeActive]}>
      <Icon name={icon} size={20} color={active ? colors.accent : colors.textMuted} />
      <Text style={styles.modeTitle}>{title}</Text>
      <Text style={styles.modeSub}>{sub}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  smart: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md,
    borderRadius: radius.md, backgroundColor: 'rgba(215,255,61,0.08)', borderWidth: 1, borderColor: 'rgba(215,255,61,0.25)',
  },
  smartText: { ...type.small, color: colors.text, flex: 1 },
  modes: { flexDirection: 'row', gap: spacing.md },
  mode: {
    flex: 1, padding: spacing.lg, gap: spacing.xs, borderRadius: radius.lg,
    backgroundColor: colors.surfaceRaised, borderWidth: 1.5, borderColor: colors.border,
  },
  modeActive: { borderColor: colors.accent, backgroundColor: 'rgba(215,255,61,0.06)' },
  modeTitle: { ...type.bodyStrong, color: colors.text, marginTop: spacing.xs },
  modeSub: { ...type.small, color: colors.textMuted },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.xl },
  switchTitle: { ...type.bodyStrong, color: colors.text },
  switchSub: { ...type.small, color: colors.textMuted, marginTop: 2 },
});

import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { SectionLabel } from '@/components/screen';
import { Sheet } from '@/components/sheet';
import { LEVELS } from '@/lib/mock-data';
import { colors, spacing, type } from '@/lib/theme';
import type { Filters } from '@/types/models';

const DISTANCES = [5, 10, 25, 50];

type Props = { visible: boolean; value: Filters; onApply: (f: Filters) => void; onClose: () => void };

// Mounted only while open, so the draft always starts from the applied filters.
export function FilterSheet(props: Props) {
  return props.visible ? <FilterSheetOpen {...props} /> : null;
}

function FilterSheetOpen({ visible, value, onApply, onClose }: Props) {
  const [draft, setDraft] = useState(value);

  const toggleLevel = (id: Filters['levels'][number]) =>
    setDraft((d) => ({ ...d, levels: d.levels.includes(id) ? d.levels.filter((l) => l !== id) : [...d.levels, id] }));

  return (
    <Sheet
      visible={visible}
      title="Filters"
      onClose={onClose}
      footer={<Button label="Show players" onPress={() => { onApply(draft); onClose(); }} />}>
      <SectionLabel>Max distance</SectionLabel>
      <View style={styles.row}>
        {DISTANCES.map((d) => (
          <Chip key={d} label={`${d} km`} selected={draft.maxDistanceKm === d} onPress={() => setDraft({ ...draft, maxDistanceKm: d })} />
        ))}
      </View>

      <SectionLabel>Padel level</SectionLabel>
      <View style={styles.row}>
        <Chip label="Any" selected={draft.levels.length === 0} onPress={() => setDraft({ ...draft, levels: [] })} />
        {LEVELS.map((l) => (
          <Chip key={l.id} label={l.label} selected={draft.levels.includes(l.id)} onPress={() => toggleLevel(l.id)} />
        ))}
      </View>

      <View style={styles.switchRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.switchTitle}>Only people here when I am</Text>
          <Text style={styles.switchSub}>Hide anyone leaving in the next few days</Text>
        </View>
        <Switch
          value={draft.sameDatesOnly}
          onValueChange={(v) => setDraft({ ...draft, sameDatesOnly: v })}
          trackColor={{ true: colors.accent, false: colors.surfaceRaised }}
          thumbColor="#fff"
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.xl },
  switchTitle: { ...type.bodyStrong, color: colors.text },
  switchSub: { ...type.small, color: colors.textMuted, marginTop: 2 },
});

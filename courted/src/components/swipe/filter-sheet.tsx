import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { IconButton } from '@/components/icon-button';
import { SectionLabel } from '@/components/screen';
import { Sheet } from '@/components/sheet';
import { LEVELS, LOCATIONS } from '@/lib/mock-data';
import { colors, radius, spacing, type } from '@/lib/theme';
import type { Filters, LocationId } from '@/types/models';

const DISTANCES = [1, 3, 5, 10, 25];
const MIN_AGE = 18;
const MAX_AGE = 70;

type Props = { visible: boolean; value: Filters; location: LocationId; onApply: (f: Filters) => void; onClose: () => void };

// Mounted only while open, so the draft always starts from the applied filters.
export function FilterSheet(props: Props) {
  return props.visible ? <FilterSheetOpen {...props} /> : null;
}

function FilterSheetOpen({ visible, value, location, onApply, onClose }: Props) {
  const [draft, setDraft] = useState(value);

  const toggleLevel = (id: Filters['levels'][number]) =>
    setDraft((d) => ({ ...d, levels: d.levels.includes(id) ? d.levels.filter((l) => l !== id) : [...d.levels, id] }));

  const setMin = (n: number) => setDraft((d) => ({ ...d, minAge: Math.max(MIN_AGE, Math.min(n, d.maxAge)) }));
  const setMax = (n: number) => setDraft((d) => ({ ...d, maxAge: Math.min(MAX_AGE, Math.max(n, d.minAge)) }));

  return (
    <Sheet
      visible={visible}
      title="Filters"
      onClose={onClose}
      footer={<Button label="Show players" onPress={() => { onApply(draft); onClose(); }} />}>
      <SectionLabel>{`How far away (in ${LOCATIONS[location].short} only)`}</SectionLabel>
      <View style={styles.row}>
        {DISTANCES.map((d) => (
          <Chip key={d} label={`${d} ${d === 1 ? 'mile' : 'miles'}`} selected={draft.maxDistanceMi === d}
            onPress={() => setDraft({ ...draft, maxDistanceMi: d })} />
        ))}
      </View>

      <SectionLabel>Age range</SectionLabel>
      <View style={styles.ageRow}>
        <Stepper label="From" value={draft.minAge} onMinus={() => setMin(draft.minAge - 1)} onPlus={() => setMin(draft.minAge + 1)} />
        <Stepper label="To" value={draft.maxAge} onMinus={() => setMax(draft.maxAge - 1)} onPlus={() => setMax(draft.maxAge + 1)} />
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

function Stepper({ label, value, onMinus, onPlus }: { label: string; value: number; onMinus: () => void; onPlus: () => void }) {
  return (
    <View style={styles.stepper}>
      <Text style={styles.stepLabel}>{label}</Text>
      <View style={styles.stepRow}>
        <IconButton icon="minus" label={`${label} younger`} size={36} onPress={onMinus} />
        <Text style={styles.stepValue}>{value}{value === MAX_AGE ? '+' : ''}</Text>
        <IconButton icon="plus" label={`${label} older`} size={36} onPress={onPlus} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  ageRow: { flexDirection: 'row', gap: spacing.md },
  stepper: { flex: 1, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border },
  stepLabel: { ...type.small, color: colors.textMuted },
  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm },
  stepValue: { ...type.heading, color: colors.text, fontSize: 22 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.xl },
  switchTitle: { ...type.bodyStrong, color: colors.text },
  switchSub: { ...type.small, color: colors.textMuted, marginTop: 2 },
});

import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInRight, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Icon } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { PhotoGrid } from '@/components/photo-grid';
import { select } from '@/lib/haptics';
import { LEVELS, LOCATIONS } from '@/lib/mock-data';
import { friendly, LOGIN_ENABLED, saveProfile } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { useApp } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { colors, radius, spacing, type } from '@/lib/theme';
import type { Day, DayPart, Gender, LocationId, MeetPreference, MyProfile, Slot } from '@/types/models';

const DAYS: Day[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const PARTS: DayPart[] = ['Morning', 'Afternoon', 'Evening'];
const STAYS: { label: string; days: number | null }[] = [
  { label: '1 week', days: 7 },
  { label: '2 weeks', days: 14 },
  { label: '1 month', days: 30 },
  { label: '3 months', days: 90 },
  { label: '6 months', days: 180 },
  { label: 'I live here', days: null },
];

const iso = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

export default function OnboardingScreen() {
  const { state, updateMe } = useApp();
  const { profile, pendingBirthdate, refreshProfile } = useAuth();
  const [saving, setSaving] = useState(false);
  // Sent to claim_referral() after the profile is saved (real accounts).
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [p, setP] = useState<MyProfile>({ ...state.me, name: state.me.name === 'You' ? '' : state.me.name });
  const [stay, setStay] = useState<number | null | undefined>(undefined);
  const [step, setStep] = useState(0);
  const set = (patch: Partial<MyProfile>) => setP((x) => ({ ...x, ...patch }));

  const allSteps: { title: string; sub: string; valid: boolean; body: ReactNode; skip?: boolean }[] = [
    {
      title: "What's your first name?",
      sub: 'This is how you appear to other players.',
      valid: p.name.trim().length >= 2,
      body: (
        <TextInput
          autoFocus value={p.name} onChangeText={(name) => set({ name })} placeholder="First name"
          placeholderTextColor={colors.textFaint} style={styles.bigInput} maxLength={20} autoCapitalize="words"
        />
      ),
    },
    {
      title: 'Add your photos',
      sub: 'Up to 6. Your first photo is the one people see first. Action shots on court get the most likes.',
      valid: p.photos.length >= 1,
      body: (
        <>
          <PhotoGrid photos={p.photos} onChange={(photos) => set({ photos })} />
          <Text style={styles.hint}>Tap a photo to make it your main one or remove it.</Text>
        </>
      ),
    },
    {
      title: 'About you',
      sub: 'So we show you the right people.',
      valid: !!p.gender && (p.relationship === 'couple' || !!p.meet),
      body: (
        <>
          <Text style={styles.label}>{"I'm here for"}</Text>
          <View style={styles.wrap}>
            <Chip label="Dating" icon="heart" selected={p.relationship === 'single'} onPress={() => set({ relationship: 'single' })} />
            <Chip label="Doubles with my partner" icon="people" selected={p.relationship === 'couple'} onPress={() => set({ relationship: 'couple' })} />
          </View>
          {p.relationship === 'couple' ? (
            <Text style={styles.hint}>{"Couples play doubles against other pairs and stay hidden from singles. You'll link your partner after setup."}</Text>
          ) : null}
          <Text style={styles.label}>I am a</Text>
          <View style={styles.wrap}>
            {(['woman', 'man', 'nonbinary'] as Gender[]).map((g) => (
              <Chip key={g} label={g === 'nonbinary' ? 'Non binary' : g[0].toUpperCase() + g.slice(1)} selected={p.gender === g} onPress={() => set({ gender: g })} />
            ))}
          </View>
          {p.relationship === 'single' ? (
            <>
              <Text style={styles.label}>I want to meet</Text>
              <View style={styles.wrap}>
                {(['women', 'men', 'everyone'] as MeetPreference[]).map((m) => (
                  <Chip key={m} label={m[0].toUpperCase() + m.slice(1)} selected={p.meet === m} onPress={() => set({ meet: m })} />
                ))}
              </View>
            </>
          ) : null}
        </>
      ),
    },
    {
      title: "What's your padel level?",
      // After sign up, your level only changes through confirmed results (server side).
      skip: !!profile,
      sub: 'Be honest. Nobody likes a sandbagger.',
      valid: !!p.level,
      body: (
        <View style={{ gap: spacing.md }}>
          {LEVELS.map((l, i) => (
            <OptionCard key={l.id} selected={p.level === l.id} onPress={() => set({ level: l.id })}>
              <View style={styles.levelBars}>
                {LEVELS.map((_, j) => (
                  <View key={j} style={[styles.levelBar, { height: 8 + j * 5 }, j <= i && { backgroundColor: colors.accent }]} />
                ))}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.optTitle}>{l.label}</Text>
                <Text style={styles.optSub}>{l.blurb}</Text>
              </View>
            </OptionCard>
          ))}
        </View>
      ),
    },
    {
      title: 'Where are you playing?',
      sub: 'Pick your island, then your home clubs.',
      valid: p.homeClubs.length > 0,
      body: (
        <>
          <View style={{ gap: spacing.md }}>
            {(Object.keys(LOCATIONS) as LocationId[]).map((id) => (
              <OptionCard key={id} selected={p.location === id} onPress={() => set({ location: id, homeClubs: [] })}>
                <Icon name="pin" size={20} color={p.location === id ? colors.accent : colors.textMuted} />
                <Text style={[styles.optTitle, { flex: 1 }]}>{LOCATIONS[id].name}</Text>
              </OptionCard>
            ))}
          </View>
          <Text style={styles.label}>Home clubs</Text>
          <View style={styles.wrap}>
            {LOCATIONS[p.location].clubs.map(({ name: c }) => {
              const on = p.homeClubs.includes(c);
              return (
                <Chip key={c} label={c} selected={on}
                  onPress={() => set({ homeClubs: on ? p.homeClubs.filter((x) => x !== c) : [...p.homeClubs, c] })} />
              );
            })}
          </View>
        </>
      ),
    },
    {
      title: 'When are you free to play?',
      sub: 'We use this to suggest first game times.',
      valid: p.availability.length > 0,
      body: (
        <View style={styles.grid}>
          <View style={styles.gridRow}>
            <View style={styles.gridDay} />
            {PARTS.map((part) => <Text key={part} style={styles.gridHead}>{part}</Text>)}
          </View>
          {DAYS.map((d) => (
            <View key={d} style={styles.gridRow}>
              <Text style={styles.gridDay}>{d}</Text>
              {PARTS.map((part) => {
                const slot = `${d} ${part}` as Slot;
                const on = p.availability.includes(slot);
                return (
                  <Pressable
                    key={slot}
                    accessibilityLabel={slot}
                    accessibilityState={{ selected: on }}
                    onPress={() => { select(); set({ availability: on ? p.availability.filter((s) => s !== slot) : [...p.availability, slot] }); }}
                    style={[styles.cell, on && styles.cellOn]}>
                    {on ? <Icon name="check" size={14} color={colors.onAccent} /> : null}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      ),
    },
    {
      title: 'How long are you in town?',
      sub: "We'll show you people who are here at the same time.",
      valid: stay !== undefined,
      body: (
        <>
          <View style={styles.wrap}>
            {STAYS.map((s) => (
              <Chip key={s.label} label={s.label} selected={stay === s.days}
                onPress={() => { setStay(s.days); set({ inTownUntil: s.days === null ? null : iso(s.days) }); }} />
            ))}
          </View>
          <Text style={styles.label}>Next stop (optional)</Text>
          <TextInput
            value={p.nextStop} onChangeText={(nextStop) => set({ nextStop })} placeholder="e.g. Canggu, Lisbon, Dubai"
            placeholderTextColor={colors.textFaint} style={styles.input}
          />
          <Text style={styles.hint}>People there can see you a week before you land.</Text>
        </>
      ),
    },
    {
      title: 'Last thing, your bio',
      sub: 'A line or two. What makes you fun to play with?',
      valid: p.bio.trim().length >= 10,
      body: (
        <>
          <TextInput
            value={p.bio} onChangeText={(bio) => set({ bio })} multiline maxLength={240}
            placeholder="Remote marketer, sunrise swimmer, owes everyone a rematch."
            placeholderTextColor={colors.textFaint} style={[styles.input, styles.bio]}
          />
          <Text style={styles.counter}>{p.bio.length}/240</Text>
          {!profile ? (
            <>
              <Text style={styles.label}>Invite code (optional)</Text>
              <TextInput
                value={inviteCode} onChangeText={(v) => setInviteCode(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
                placeholder="From a friend? Get a free Boost" placeholderTextColor={colors.textFaint}
                autoCapitalize="characters" autoCorrect={false} style={styles.input}
              />
            </>
          ) : null}
          <Text style={styles.label}>Instagram (optional)</Text>
          <View style={styles.instaRow}>
            <Text style={styles.at}>@</Text>
            <TextInput
              value={p.instagram} onChangeText={(v) => set({ instagram: v.replace(/[^a-zA-Z0-9._]/g, '').slice(0, 30) })}
              placeholder="yourhandle" placeholderTextColor={colors.textFaint} autoCapitalize="none" autoCorrect={false}
              style={[styles.input, { flex: 1 }]}
            />
          </View>
          <Text style={styles.hint}>Only shown to people you match with.</Text>
        </>
      ),
    },
  ];

  const steps = allSteps.filter((x) => !x.skip);
  const current = steps[step];
  const last = step === steps.length - 1;
  const progress = useAnimatedStyle(() => ({ width: withTiming(`${((step + 1) / steps.length) * 100}%`) }));

  const next = async () => {
    if (!last) { setStep(step + 1); return; }
    const clean = { ...p, name: p.name.trim(), bio: p.bio.trim() };
    setSaving(true); setError(null);
    try {
      if (LOGIN_ENABLED) await saveProfile(clean, pendingBirthdate);
      if (LOGIN_ENABLED && inviteCode.length === 6) await supabase.rpc('claim_referral', { code: inviteCode }); // ignore if invalid
      updateMe(clean, true);
      if (LOGIN_ENABLED) await refreshProfile();
      router.replace(clean.relationship === 'couple' && !state.partner ? '/partner' : '/swipe');
    } catch (e) {
      setError(friendly(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.top}>
          <IconButton icon="back" label="Back" onPress={() => (step === 0 ? router.back() : setStep(step - 1))} />
          <View style={styles.track}><Animated.View style={[styles.fill, progress]} /></View>
          <Text style={styles.count}>{step + 1}/{steps.length}</Text>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Animated.View key={step} entering={FadeInRight.duration(300)}>
            <Text style={styles.title}>{current.title}</Text>
            <Text style={styles.sub}>{current.sub}</Text>
            <View style={{ marginTop: spacing.xl }}>{current.body}</View>
          </Animated.View>
        </ScrollView>

        <View style={styles.footer}>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Button
            label={saving ? 'Saving your profile…' : last ? (profile ? 'Save changes' : 'Start swiping') : 'Continue'}
            disabled={!current.valid || saving}
            onPress={next}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function OptionCard({ selected, onPress, children }: { selected: boolean; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => { select(); onPress(); }}
      style={[styles.opt, selected && styles.optOn]}>
      {children}
      <View style={[styles.radio, selected && styles.radioOn]}>
        {selected ? <Icon name="check" size={12} color={colors.onAccent} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.xl, paddingTop: spacing.sm },
  track: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  fill: { height: 4, borderRadius: 2, backgroundColor: colors.accent },
  count: { ...type.small, color: colors.textMuted, width: 32, textAlign: 'right' },
  body: { padding: spacing.xl, paddingBottom: 40 },
  title: { ...type.title, fontSize: 32, lineHeight: 36, color: colors.text },
  sub: { ...type.body, color: colors.textMuted, marginTop: spacing.sm },
  label: { ...type.label, color: colors.textMuted, marginTop: spacing.xl, marginBottom: spacing.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  bigInput: { color: colors.text, fontSize: 34, fontWeight: '700', borderBottomWidth: 2, borderBottomColor: colors.accent, paddingVertical: spacing.sm },
  input: {
    minHeight: 56, borderRadius: radius.md, paddingHorizontal: spacing.lg, backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border, color: colors.text, fontSize: 16,
  },
  bio: { minHeight: 140, paddingTop: spacing.lg, textAlignVertical: 'top', lineHeight: 22 },
  counter: { ...type.small, color: colors.textFaint, textAlign: 'right', marginTop: spacing.sm },
  hint: { ...type.small, color: colors.textMuted, marginTop: spacing.sm },
  instaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  at: { ...type.heading, color: colors.textMuted },
  opt: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.lg, borderRadius: radius.lg,
    backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border,
  },
  optOn: { borderColor: colors.accent, backgroundColor: 'rgba(215,255,61,0.05)' },
  optTitle: { ...type.bodyStrong, color: colors.text },
  optSub: { ...type.small, color: colors.textMuted, marginTop: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  levelBars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, width: 36 },
  levelBar: { width: 6, borderRadius: 2, backgroundColor: colors.surfaceRaised },
  grid: { gap: spacing.sm },
  gridRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  gridHead: { flex: 1, ...type.small, color: colors.textMuted, textAlign: 'center' },
  gridDay: { width: 40, ...type.bodyStrong, color: colors.text },
  cell: { flex: 1, height: 44, borderRadius: radius.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  cellOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  error: { ...type.bodyStrong, color: colors.pass, marginBottom: spacing.md },
  footer: { paddingHorizontal: spacing.xl, paddingBottom: spacing.md, paddingTop: spacing.sm },
});

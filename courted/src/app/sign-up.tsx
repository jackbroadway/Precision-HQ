import { router } from 'expo-router';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Icon } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { warn } from '@/lib/haptics';
import { ageFromDob } from '@/lib/smart';
import { colors, radius, spacing, type } from '@/lib/theme';

const CODES = [
  { code: '+66', label: '🇹🇭 +66' },
  { code: '+62', label: '🇮🇩 +62' },
  { code: '+44', label: '🇬🇧 +44' },
  { code: '+61', label: '🇦🇺 +61' },
  { code: '+1', label: '🇺🇸 +1' },
];

// Demo sign up. Real version sends an SMS code through Supabase Auth and
// stores the date of birth privately (only age is ever shown to others).
export default function SignUpScreen() {
  const [code, setCode] = useState('+66');
  const [phone, setPhone] = useState('');
  const [dd, setDd] = useState('');
  const [mm, setMm] = useState('');
  const [yyyy, setYyyy] = useState('');
  const [error, setError] = useState<string | null>(null);
  const mmRef = useRef<ComponentRef<typeof TextInput>>(null);
  const yyRef = useRef<ComponentRef<typeof TextInput>>(null);

  const age = useMemo(() => {
    if (dd.length < 1 || mm.length < 1 || yyyy.length !== 4) return null;
    return ageFromDob(Number(dd), Number(mm), Number(yyyy));
  }, [dd, mm, yyyy]);

  const phoneOk = phone.replace(/\D/g, '').length >= 7;
  const dobComplete = yyyy.length === 4;
  const dobProblem = !dobComplete
    ? null
    : age === null || age > 100
      ? 'That date does not look right'
      : age < 18
        ? 'Sorry, you need to be 18 or over to use Courted'
        : null;
  const adult = dobComplete && !dobProblem;

  const go = (needPhone: boolean) => {
    if (!adult) { warn(); setError(dobProblem ?? 'Add your birthday first'); return; }
    if (needPhone && !phoneOk) { warn(); setError('Add your phone number'); return; }
    setError(null);
    router.replace('/onboarding');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.top}>
          <IconButton icon="back" label="Back" onPress={() => router.back()} />
        </View>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>{"Let's get you\non court"}</Text>
          <Text style={styles.sub}>Takes about a minute.</Text>

          <Text style={styles.label}>Your birthday</Text>
          <View style={styles.dobRow}>
            <TextInput
              style={[styles.input, styles.dobSmall]} placeholder="DD" placeholderTextColor={colors.textFaint}
              keyboardType="number-pad" maxLength={2} value={dd}
              onChangeText={(t) => { setDd(t); if (t.length === 2) mmRef.current?.focus(); }}
            />
            <TextInput
              ref={mmRef} style={[styles.input, styles.dobSmall]} placeholder="MM" placeholderTextColor={colors.textFaint}
              keyboardType="number-pad" maxLength={2} value={mm}
              onChangeText={(t) => { setMm(t); if (t.length === 2) yyRef.current?.focus(); }}
            />
            <TextInput
              ref={yyRef} style={[styles.input, { flex: 1 }]} placeholder="YYYY" placeholderTextColor={colors.textFaint}
              keyboardType="number-pad" maxLength={4} value={yyyy} onChangeText={setYyyy}
            />
          </View>
          <View style={styles.hintRow}>
            <Icon name="shield" size={13} color={dobProblem ? colors.pass : colors.textMuted} />
            <Text style={[styles.hint, dobProblem && { color: colors.pass }]}>
              {dobProblem ?? (adult ? `You're ${age}. Only your age is shown, never your birthday.` : 'Only your age is shown, never your birthday.')}
            </Text>
          </View>

          <Text style={styles.label}>Phone number</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.codes}>
            {CODES.map((c) => (
              <Chip key={c.code} label={c.label} selected={code === c.code} onPress={() => setCode(c.code)} />
            ))}
          </ScrollView>
          <View style={styles.phoneRow}>
            <Text style={styles.code}>{code}</Text>
            <TextInput
              style={[styles.input, { flex: 1 }]} placeholder="Mobile number" placeholderTextColor={colors.textFaint}
              keyboardType="phone-pad" textContentType="telephoneNumber" value={phone} onChangeText={setPhone}
            />
          </View>
          <Text style={styles.hint}>{"We'll text you a code. Your number is never shown to anyone."}</Text>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.actions}>
            <Button label="Send code" disabled={!phoneOk || !adult} onPress={() => go(true)} />
            <View style={styles.or}>
              <View style={styles.rule} /><Text style={styles.orText}>or</Text><View style={styles.rule} />
            </View>
            {Platform.OS === 'ios' ? <Button label="Continue with Apple" variant="secondary" onPress={() => go(false)} /> : null}
            <Button label="Continue with Google" variant="secondary" onPress={() => go(false)} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  top: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm },
  body: { padding: spacing.xl, paddingBottom: 60 },
  title: { ...type.title, fontSize: 34, lineHeight: 38, color: colors.text },
  sub: { ...type.body, color: colors.textMuted, marginTop: spacing.sm },
  label: { ...type.label, color: colors.textMuted, marginTop: spacing.xxl, marginBottom: spacing.md },
  input: {
    height: 56, borderRadius: radius.md, paddingHorizontal: spacing.lg, backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border, color: colors.text, fontSize: 18, fontWeight: '600',
  },
  dobRow: { flexDirection: 'row', gap: spacing.sm },
  dobSmall: { width: 76, textAlign: 'center' },
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm },
  hint: { ...type.small, color: colors.textMuted, marginTop: spacing.sm, flexShrink: 1 },
  codes: { gap: spacing.sm, paddingBottom: spacing.md },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  code: { ...type.heading, color: colors.text, width: 48 },
  error: { ...type.bodyStrong, color: colors.pass, marginTop: spacing.lg },
  actions: { gap: spacing.md, marginTop: spacing.xxl },
  or: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginVertical: spacing.xs },
  rule: { flex: 1, height: 1, backgroundColor: colors.border },
  orText: { ...type.small, color: colors.textFaint },
});

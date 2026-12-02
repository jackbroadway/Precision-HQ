import { router } from 'expo-router';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { friendly, LOGIN_ENABLED, sendEmailCode, verifyEmailCode } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { success, warn } from '@/lib/haptics';
import { ageFromDob } from '@/lib/smart';
import { colors, radius, spacing, type } from '@/lib/theme';

type Step = 'email' | 'code' | 'birthday';

/**
 * Sign in or sign up with a 6 digit code sent by email.
 * New people then add their birthday (18+ is enforced by the server too).
 * Phone and Apple/Google sign in get added before launch.
 */
export default function SignUpScreen() {
  const { session, profile, linkError, refreshProfile, setPendingBirthdate } = useAuth();
  // Signed in but no profile yet (e.g. closed the app mid sign up): go to birthday.
  const [chosenStep, setStep] = useState<Step>('email');
  // Signed in (code or email link) but no profile yet: birthday is next.
  // Preview mode (sign in switched off): straight to birthday.
  const step: Step = !LOGIN_ENABLED || (session && !profile) ? 'birthday' : chosenStep;
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [dd, setDd] = useState('');
  const [mm, setMm] = useState('');
  const [yyyy, setYyyy] = useState('');
  const mmRef = useRef<ComponentRef<typeof TextInput>>(null);
  const yyRef = useRef<ComponentRef<typeof TextInput>>(null);

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const age = useMemo(() => (yyyy.length === 4 && dd && mm ? ageFromDob(Number(dd), Number(mm), Number(yyyy)) : null), [dd, mm, yyyy]);
  const dobProblem = yyyy.length < 4 ? null
    : age === null || age > 100 ? 'That date does not look right'
    : age < 18 ? 'Sorry, you need to be 18 or over to use this app' : null;
  const adult = yyyy.length === 4 && !dobProblem;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError(null);
    try { await fn(); } catch (e) { warn(); setError(friendly(e)); } finally { setBusy(false); }
  };

  const send = () => run(async () => {
    await sendEmailCode(email.trim().toLowerCase());
    success();
    setStep('code');
  });

  const verify = () => run(async () => {
    await verifyEmailCode(email.trim().toLowerCase(), code.trim());
    const profile = await refreshProfile();
    success();
    if (profile?.onboarded) router.replace('/swipe');
    else if (profile) router.replace('/onboarding');
    else setStep('birthday');
  });

  const toOnboarding = () => {
    if (!adult) { warn(); setError(dobProblem ?? 'Add your birthday first'); return; }
    setPendingBirthdate(`${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`);
    router.replace('/onboarding');
  };

  const back = () => {
    setError(null);
    if (step === 'code') setStep('email');
    else router.back();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.top}>
          {step !== 'birthday' || !LOGIN_ENABLED ? <IconButton icon="back" label="Back" onPress={back} /> : <View style={{ height: 44 }} />}
        </View>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Animated.View key={step} entering={FadeInRight.duration(250)}>
            {step === 'email' ? (
              <>
                <Text style={styles.title}>{"Let's get you\non court"}</Text>
                <Text style={styles.sub}>{"Enter your email and we'll send you a 6 digit code. No password needed."}</Text>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  autoFocus value={email} onChangeText={setEmail} placeholder="you@example.com"
                  placeholderTextColor={colors.textFaint} keyboardType="email-address" autoCapitalize="none"
                  autoCorrect={false} autoComplete="email" textContentType="emailAddress" style={styles.input}
                  returnKeyType="send" onSubmitEditing={() => emailOk && send()}
                />
                <View style={styles.hintRow}>
                  <Icon name="shield" size={13} color={colors.textMuted} />
                  <Text style={styles.hint}>Your email is never shown to anyone.</Text>
                </View>
              </>
            ) : null}

            {step === 'code' ? (
              <>
                <Text style={styles.title}>Check your email</Text>
                <Text style={styles.sub}>
                  {`We emailed ${email.trim()}. Open that email on this phone and tap the link to sign in, or type the code if your email shows one. Check spam too.`}
                </Text>
                <Text style={styles.label}>Code</Text>
                <TextInput
                  autoFocus value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 8))}
                  placeholder="123456" placeholderTextColor={colors.textFaint} keyboardType="number-pad"
                  textContentType="oneTimeCode" autoComplete="one-time-code" style={[styles.input, styles.code]}
                />
                <View style={{ marginTop: spacing.md }}>
                  <Button label="Send a new code" variant="ghost" size="md" onPress={send} disabled={busy} />
                </View>
              </>
            ) : null}

            {step === 'birthday' ? (
              <>
                <Text style={styles.title}>{"When's your birthday?"}</Text>
                <Text style={styles.sub}>Only your age is shown, never your birthday. You need to be 18 or over.</Text>
                <Text style={styles.label}>Birthday</Text>
                <View style={styles.dobRow}>
                  <TextInput style={[styles.input, styles.dobSmall]} placeholder="DD" placeholderTextColor={colors.textFaint}
                    keyboardType="number-pad" maxLength={2} value={dd}
                    onChangeText={(t) => { setDd(t); if (t.length === 2) mmRef.current?.focus(); }} />
                  <TextInput ref={mmRef} style={[styles.input, styles.dobSmall]} placeholder="MM" placeholderTextColor={colors.textFaint}
                    keyboardType="number-pad" maxLength={2} value={mm}
                    onChangeText={(t) => { setMm(t); if (t.length === 2) yyRef.current?.focus(); }} />
                  <TextInput ref={yyRef} style={[styles.input, { flex: 1 }]} placeholder="YYYY" placeholderTextColor={colors.textFaint}
                    keyboardType="number-pad" maxLength={4} value={yyyy} onChangeText={setYyyy} />
                </View>
                <View style={styles.hintRow}>
                  <Icon name="shield" size={13} color={dobProblem ? colors.pass : colors.textMuted} />
                  <Text style={[styles.hint, dobProblem && { color: colors.pass }]}>
                    {dobProblem ?? (adult ? `You're ${age}. You can't change this later, so make sure it's right.` : "You can't change this later.")}
                  </Text>
                </View>
              </>
            ) : null}

            {error || linkError ? <Text style={styles.error}>{error ?? linkError}</Text> : null}
          </Animated.View>
        </ScrollView>

        <View style={styles.footer}>
          {step === 'email' ? <Button label={busy ? 'Sending…' : 'Send code'} disabled={!emailOk || busy} onPress={send} /> : null}
          {step === 'code' ? <Button label={busy ? 'Checking…' : 'Continue'} disabled={code.length < 6 || busy} onPress={verify} /> : null}
          {step === 'birthday' ? (
            <>
              <Text style={styles.legal}>
                By continuing you agree to our{' '}
                <Text style={styles.link} onPress={() => router.push('/legal/terms')}>Terms</Text>,{' '}
                <Text style={styles.link} onPress={() => router.push('/legal/privacy')}>Privacy policy</Text> and{' '}
                <Text style={styles.link} onPress={() => router.push('/legal/guidelines')}>Community guidelines</Text>.
              </Text>
              <Button label="Continue" disabled={!adult} onPress={toOnboarding} />
            </>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  top: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm },
  body: { padding: spacing.xl, paddingBottom: 40 },
  title: { ...type.title, fontSize: 34, lineHeight: 38, color: colors.text },
  sub: { ...type.body, color: colors.textMuted, marginTop: spacing.sm },
  label: { ...type.label, color: colors.textMuted, marginTop: spacing.xxl, marginBottom: spacing.md },
  input: {
    height: 56, borderRadius: radius.md, paddingHorizontal: spacing.lg, backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border, color: colors.text, fontSize: 18, fontWeight: '600',
  },
  code: { fontSize: 28, letterSpacing: 8, textAlign: 'center' },
  dobRow: { flexDirection: 'row', gap: spacing.sm },
  dobSmall: { width: 76, textAlign: 'center' },
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm },
  hint: { ...type.small, color: colors.textMuted, flexShrink: 1 },
  error: { ...type.bodyStrong, color: colors.pass, marginTop: spacing.lg },
  legal: { ...type.small, color: colors.textMuted, textAlign: 'center', marginBottom: spacing.md },
  link: { color: colors.text, textDecorationLine: 'underline' },
  footer: { paddingHorizontal: spacing.xl, paddingBottom: spacing.md, paddingTop: spacing.sm },
});

import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Icon, type IconName } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { friendly, LOGIN_ENABLED } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { success, warn } from '@/lib/haptics';
import { useApp } from '@/lib/store';
import { colors, radius, spacing, type } from '@/lib/theme';
import { startVerification, type VerificationKind } from '@/lib/verification';

type Status = 'idle' | 'starting' | 'checking' | 'failed';

/**
 * Get verified: a selfie check (blue tick) and an ID check (gold badge).
 * Persona runs the checks on its own secure page; our server hears the result
 * directly from Persona, so a badge can never be faked from the phone.
 */
export default function VerifyScreen() {
  const { state, updateMe } = useApp();
  const { refreshProfile } = useAuth();
  const me = state.me;
  const [status, setStatus] = useState<Record<VerificationKind, Status>>({ selfie: 'idle', id: 'idle' });
  const [error, setError] = useState<string | null>(null);

  const set = (kind: VerificationKind, s: Status) => setStatus((x) => ({ ...x, [kind]: s }));
  const isDone = (kind: VerificationKind) => (kind === 'id' ? me.idVerified : me.verified);

  // After the Persona page closes, the result arrives on our server within
  // seconds. Check a few times for the badge to appear.
  const waitForResult = async (kind: VerificationKind) => {
    for (let i = 0; i < 20; i++) {
      const p = await refreshProfile();
      if (p && (kind === 'id' ? p.id_verified : p.verified)) { success(); set(kind, 'idle'); return; }
      await new Promise((r) => setTimeout(r, 3000));
    }
    set(kind, 'checking'); // still being reviewed; it will show up later
  };

  const start = async (kind: VerificationKind) => {
    setError(null);
    if (!LOGIN_ENABLED) {
      // Preview mode: nothing is sent anywhere, we just show what passing looks like.
      set(kind, 'checking');
      setTimeout(() => {
        updateMe(kind === 'id' ? { idVerified: true, verified: true } : { verified: true });
        success();
        set(kind, 'idle');
      }, 2500);
      return;
    }
    try {
      set(kind, 'starting');
      const res = await startVerification(kind);
      if (res.alreadyVerified) { await refreshProfile(); set(kind, 'idle'); return; }
      if (!res.url) throw new Error('Could not start verification');
      await WebBrowser.openBrowserAsync(res.url, { presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET });
      set(kind, 'checking');
      await waitForResult(kind);
    } catch (e) {
      warn();
      setError(friendly(e));
      set(kind, 'failed');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        <IconButton icon="back" label="Back" onPress={() => router.back()} />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title}>Get verified</Text>
        <Text style={styles.sub}>
          Verified players get more matches and show up first. It keeps everyone safe when meeting someone new, especially abroad.
        </Text>

        <Check
          icon="verified" color={colors.tick} title="Selfie check" badge="Blue tick"
          text="A quick live selfie to prove you're real and match your photos. About 30 seconds."
          done={isDone('selfie')} status={status.selfie} onStart={() => start('selfie')} cta="Start selfie check"
        />
        <Check
          icon="idcard" color={colors.gold} title="ID check" badge="Gold ID badge"
          text="Your passport, ID card or driving licence plus a selfie. Proves your age and identity. About 2 minutes."
          done={isDone('id')} status={status.id} onStart={() => start('id')} cta="Start ID check"
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.privacy}>
          <Icon name="lock" size={16} color={colors.textMuted} />
          <Text style={styles.privacyText}>
            Checks are run by Persona, a specialist verification company. We never see or store your ID or selfie. We only keep whether you passed.
          </Text>
        </View>
        {!LOGIN_ENABLED ? (
          <Text style={styles.demo}>Preview mode: tapping a check shows what passing looks like. Real checks start once sign in is switched on.</Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Check({ icon, color, title, badge, text, done, status, onStart, cta }: {
  icon: IconName; color: string; title: string; badge: string; text: string;
  done: boolean; status: Status; onStart: () => void; cta: string;
}) {
  return (
    <View style={[styles.card, done && { borderColor: color }]}>
      <View style={styles.cardHead}>
        <View style={[styles.iconWrap, { backgroundColor: `${color}22` }]}><Icon name={icon} size={22} color={color} /></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={[styles.badge, { color }]}>{badge}</Text>
        </View>
        {done ? <Icon name="check" size={20} color={colors.like} /> : null}
      </View>
      <Text style={styles.cardText}>{text}</Text>
      {done ? (
        <Text style={[styles.doneText, { color: colors.like }]}>Done. Your badge is showing on your profile.</Text>
      ) : status === 'checking' ? (
        <Text style={styles.doneText}>Checking… this usually takes under a minute. You can leave this screen.</Text>
      ) : (
        <Button label={status === 'starting' ? 'Opening…' : cta} onPress={onStart} disabled={status === 'starting'} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  top: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm },
  body: { padding: spacing.xl, paddingBottom: 60, gap: spacing.lg },
  title: { ...type.title, fontSize: 34, color: colors.text },
  sub: { ...type.body, color: colors.textMuted, marginTop: -spacing.sm },
  card: { padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border, gap: spacing.md },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconWrap: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { ...type.heading, color: colors.text },
  badge: { ...type.small, fontWeight: '700' },
  cardText: { ...type.body, color: colors.textMuted },
  doneText: { ...type.bodyStrong, color: colors.textMuted },
  error: { ...type.bodyStrong, color: colors.pass },
  privacy: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  privacyText: { ...type.small, color: colors.textMuted, flex: 1 },
  demo: { ...type.small, color: colors.gold },
});

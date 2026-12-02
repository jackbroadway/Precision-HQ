import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { IconButton } from '@/components/icon-button';
import { friendly } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { DEMO } from '@/lib/demo';
import { select, success } from '@/lib/haptics';
import { timeAgo } from '@/lib/smart';
import { supabase } from '@/lib/supabase';
import { colors, radius, spacing, type } from '@/lib/theme';

type Report = {
  id: string; reason: string; details: string | null; status: 'open' | 'actioned' | 'dismissed'; created_at: string;
  reporter_name: string | null; reported_id: string; reported_name: string | null; reported_banned: boolean; reports_against: number;
};

const ago = (h: number) => new Date(Date.now() - h * 3600000).toISOString();
const SAMPLE: Report[] = [
  { id: 'r1', reason: 'Fake profile', details: 'Photos look like a model, will not video call', status: 'open', created_at: ago(2), reporter_name: 'Mia', reported_id: 'x1', reported_name: 'Brad', reported_banned: false, reports_against: 3 },
  { id: 'r2', reason: 'Inappropriate messages', details: null, status: 'open', created_at: ago(9), reporter_name: 'Ana', reported_id: 'x2', reported_name: 'Leo', reported_banned: false, reports_against: 1 },
  { id: 'r3', reason: 'Underage', details: 'Said he is 17 in chat', status: 'open', created_at: ago(26), reporter_name: 'Sofia', reported_id: 'x3', reported_name: 'Tim', reported_banned: false, reports_against: 2 },
];

/** Admins only: review reports, ban or dismiss. The server checks admin rights on every action. */
export default function AdminScreen() {
  const { profile } = useAuth();
  const [onlyOpen, setOnlyOpen] = useState(true);
  const [reports, setReports] = useState<Report[]>(DEMO ? SAMPLE : []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    const { data, error: e } = await supabase.rpc('admin_reports', { only_open: onlyOpen });
    if (e) setError(friendly(e)); else { setReports((data ?? []) as Report[]); setError(null); }
  }, [onlyOpen]);

  // Pull to refresh
  const load = useCallback(async () => {
    if (DEMO) return;
    setLoading(true);
    await fetchReports();
    setLoading(false);
  }, [fetchReports]);

  useEffect(() => {
    if (DEMO) return;
    supabase.rpc('admin_reports', { only_open: onlyOpen }).then(({ data, error: e }) => {
      if (e) setError(friendly(e)); else { setReports((data ?? []) as Report[]); setError(null); }
    });
  }, [onlyOpen]);

  const act = async (r: Report, action: 'ban' | 'dismiss') => {
    if (DEMO) {
      setReports((xs) => xs.map((x) => (x.id === r.id ? { ...x, status: action === 'ban' ? 'actioned' : 'dismissed', reported_banned: action === 'ban' || x.reported_banned } : x)));
      success();
      return;
    }
    const { error: e } = action === 'ban'
      ? await supabase.rpc('admin_ban', { target: r.reported_id, reason: r.reason })
      : await supabase.rpc('admin_dismiss_report', { report: r.id });
    if (e) setError(friendly(e)); else { success(); load(); }
  };

  const confirmBan = (r: Report) =>
    Alert.alert(`Ban ${r.reported_name ?? 'this user'}?`, 'They lose access straight away and all their matches end.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Ban', style: 'destructive', onPress: () => act(r, 'ban') },
    ]);

  if (!DEMO && !profile?.is_admin) {
    return (
      <SafeAreaView style={[styles.safe, styles.center]}>
        <Text style={styles.sub}>This area is for the team only.</Text>
        <Button label="Back" variant="secondary" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  const shown = reports.filter((r) => !onlyOpen || r.status === 'open');

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        <IconButton icon="back" label="Back" onPress={() => router.back()} />
        <Text style={styles.title}>Reports</Text>
      </View>
      <View style={styles.segment}>
        {[true, false].map((v) => (
          <Pressable key={String(v)} onPress={() => { select(); setOnlyOpen(v); }} style={[styles.segBtn, onlyOpen === v && styles.segOn]}>
            <Text style={[styles.segText, onlyOpen === v && styles.segTextOn]}>{v ? 'Open' : 'All'}</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.list} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.accent} />}>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {shown.length === 0 ? <Text style={styles.sub}>Nothing to review. Nice.</Text> : null}
        {shown.map((r) => (
          <View key={r.id} style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.reason}>{r.reason}</Text>
              <Text style={styles.time}>{timeAgo(new Date(r.created_at).getTime())}</Text>
            </View>
            <Text style={styles.who}>
              {r.reporter_name ?? 'Deleted user'} reported <Text style={{ color: colors.text, fontWeight: '700' }}>{r.reported_name ?? 'deleted user'}</Text>
            </Text>
            {r.details ? <Text style={styles.details}>“{r.details}”</Text> : null}
            <Text style={[styles.count, r.reports_against > 1 && { color: colors.pass }]}>
              {r.reports_against === 1 ? 'First report against them' : `${r.reports_against} reports against them`}
              {r.reported_banned ? ' · banned' : ''}
            </Text>
            {r.status === 'open' ? (
              <View style={styles.actions}>
                <View style={{ flex: 1 }}><Button size="md" variant="danger" label="Ban" onPress={() => confirmBan(r)} /></View>
                <View style={{ flex: 1 }}><Button size="md" variant="secondary" label="Dismiss" onPress={() => act(r, 'dismiss')} /></View>
              </View>
            ) : (
              <Text style={styles.statusText}>{r.status === 'actioned' ? 'Banned' : 'Dismissed'}</Text>
            )}
          </View>
        ))}
        {DEMO ? <Text style={styles.demo}>Preview mode: sample reports. Real ones appear here for admins once accounts are on.</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.xl, paddingTop: spacing.sm },
  title: { ...type.title, color: colors.text },
  segment: { flexDirection: 'row', margin: spacing.xl, marginBottom: 0, padding: 4, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  segBtn: { flex: 1, paddingVertical: spacing.sm, borderRadius: radius.pill, alignItems: 'center' },
  segOn: { backgroundColor: colors.surfaceRaised },
  segText: { ...type.bodyStrong, color: colors.textMuted },
  segTextOn: { color: colors.text },
  list: { padding: spacing.xl, gap: spacing.md, paddingBottom: 60 },
  card: { padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  reason: { ...type.bodyStrong, color: colors.text, fontSize: 17 },
  time: { ...type.small, color: colors.textFaint },
  who: { ...type.body, color: colors.textMuted },
  details: { ...type.body, color: colors.text, fontStyle: 'italic' },
  count: { ...type.small, color: colors.textMuted },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  statusText: { ...type.small, color: colors.textMuted, fontWeight: '700', marginTop: spacing.xs },
  sub: { ...type.body, color: colors.textMuted },
  error: { ...type.bodyStrong, color: colors.pass },
  demo: { ...type.small, color: colors.gold },
});

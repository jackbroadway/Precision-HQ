import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '@/components/icon-button';
import { LEGAL, type LegalDoc } from '@/lib/legal';
import { colors, spacing, type } from '@/lib/theme';

/** Privacy policy, terms of use and community guidelines. */
export default function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc: LegalDoc }>();
  const page = LEGAL[doc as LegalDoc] ?? LEGAL.terms;
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        <IconButton icon="back" label="Back" onPress={() => router.back()} />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title}>{page.title}</Text>
        <Text style={styles.updated}>{page.updated}</Text>
        {page.sections.map((s) => (
          <View key={s.h} style={styles.section}>
            <Text style={styles.h}>{s.h}</Text>
            {s.p.map((p) => <Text key={p} style={styles.p}>{p}</Text>)}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  top: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm },
  body: { padding: spacing.xl, paddingBottom: 60 },
  title: { ...type.title, color: colors.text },
  updated: { ...type.small, color: colors.textMuted, marginTop: spacing.xs },
  section: { marginTop: spacing.xl, gap: spacing.sm },
  h: { ...type.heading, color: colors.text, fontSize: 18 },
  p: { ...type.body, color: colors.textMuted },
});

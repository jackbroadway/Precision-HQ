import { useState, type ReactNode } from 'react';
import { FlatList, Modal, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '@/components/icon-button';
import { Photo } from '@/components/photo';
import { colors, spacing } from '@/lib/theme';

type Props = {
  visible: boolean;
  photos: string[];
  /** Shown for a photo that's missing or fails to load (e.g. gradient and initial). */
  fallback: (index: number) => ReactNode;
  onClose: () => void;
  onPass: () => void;
  onLike: () => void;
};

/**
 * Tap a card to see the photos big: full screen, no writing. Swipe sideways
 * through them, then pass or like right here (or close and keep swiping).
 */
export function PhotoViewer({ visible, photos, fallback, onClose, onPass, onLike }: Props) {
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const pages = photos.length ? photos : [''];

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <FlatList
          data={pages}
          keyExtractor={(uri, i) => `${i}-${uri}`}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
          renderItem={({ item, index: i }) => (
            <View style={{ width, height }}>
              <Photo uri={item || undefined} style={StyleSheet.absoluteFill} fallback={<View style={StyleSheet.absoluteFill}>{fallback(i)}</View>} />
            </View>
          )}
        />

        <SafeAreaView style={styles.overlay} pointerEvents="box-none">
          <View style={styles.top} pointerEvents="box-none">
            {pages.length > 1 ? (
              <View style={styles.bars}>
                {pages.map((_, i) => <View key={i} style={[styles.bar, i === index && styles.barOn]} />)}
              </View>
            ) : <View style={{ flex: 1 }} />}
            <IconButton icon="close" label="Close photos" onPress={onClose} background="rgba(0,0,0,0.45)" />
          </View>

          <View style={styles.actions} pointerEvents="box-none">
            <IconButton icon="close" label="Pass" size={64} color={colors.pass} background="rgba(0,0,0,0.55)" onPress={onPass} />
            <IconButton icon="heart" label="Like" size={64} color={colors.onAccent} background={colors.accent} onPress={onLike} />
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  overlay: { ...StyleSheet.absoluteFill, justifyContent: 'space-between' },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  bars: { flex: 1, flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)' },
  barOn: { backgroundColor: '#fff' },
  actions: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.xxxl, paddingBottom: spacing.xl },
});

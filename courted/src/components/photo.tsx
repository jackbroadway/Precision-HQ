import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import type { StyleProp, ImageStyle } from 'react-native';

type Props = { uri?: string; style: StyleProp<ImageStyle>; fallback: ReactNode };

/** A photo that quietly falls back (e.g. to a gradient) if it is missing or fails to load. */
export function Photo({ uri, style, fallback }: Props) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!uri || failed === uri) return <>{fallback}</>;
  return <Image source={{ uri }} style={style} contentFit="cover" transition={150} onError={() => setFailed(uri)} />;
}

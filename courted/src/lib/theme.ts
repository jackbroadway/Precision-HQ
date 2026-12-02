// Courted design system. Dark, premium, one bright accent (padel ball).

export const colors = {
  bg: '#0A0B0D',
  surface: '#14161A',
  surfaceRaised: '#1C1F25',
  border: 'rgba(255,255,255,0.08)',
  borderStrong: 'rgba(255,255,255,0.16)',
  text: '#F5F6F8',
  textMuted: '#8B919B',
  textFaint: '#5A606A',
  accent: '#D7FF3D', // padel ball
  onAccent: '#0A0B0D',
  like: '#3DDC97',
  pass: '#FF5C7A',
  gold: '#F5C451',
  tick: '#3BA7FF', // selfie verified
  overlay: 'rgba(0,0,0,0.6)',
} as const;

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;

export const type = {
  display: { fontSize: 40, fontWeight: '800', letterSpacing: -1.2, lineHeight: 44 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6, lineHeight: 32 },
  heading: { fontSize: 20, fontWeight: '700', letterSpacing: -0.3 },
  body: { fontSize: 16, fontWeight: '400', lineHeight: 22 },
  bodyStrong: { fontSize: 16, fontWeight: '600', lineHeight: 22 },
  small: { fontSize: 13, fontWeight: '500', lineHeight: 18 },
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
} as const;

/** Kept for older components: the app is dark only. */
export function useThemeColors() {
  return colors;
}

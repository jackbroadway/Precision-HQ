import { useColorScheme } from 'react-native';

const palette = {
  light: {
    background: '#FFFFFF',
    surface: '#F3F5F2',
    text: '#111511',
    textMuted: '#5F6B5F',
    accent: '#C6F432', // padel ball yellow
    onAccent: '#111511',
    border: '#E2E6E0',
  },
  dark: {
    background: '#0E110E',
    surface: '#1A1F1A',
    text: '#F4F7F2',
    textMuted: '#9AA69A',
    accent: '#C6F432',
    onAccent: '#111511',
    border: '#2A312A',
  },
};

export type ThemeColors = typeof palette.light;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radius = { md: 12, lg: 20, pill: 999 } as const;

export function useThemeColors(): ThemeColors {
  return useColorScheme() === 'dark' ? palette.dark : palette.light;
}

import { Platform } from 'react-native';

/** Space to leave at the bottom of tab screens so content clears the tab bar. */
export const BOTTOM_INSET = Platform.OS === 'ios' ? 96 : 24;

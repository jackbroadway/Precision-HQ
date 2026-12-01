import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';


// These come from the .env file (see .env.example). Only the PUBLIC key
// belongs in the app. Never put the service_role / secret key here.
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const isSupabaseConfigured =
  supabaseUrl.startsWith('https://') &&
  !supabaseUrl.includes('your-project-ref') &&
  supabaseAnonKey.length > 0 &&
  !supabaseAnonKey.startsWith('your-');

if (!isSupabaseConfigured) {
  console.warn(
    '[supabase] Keys missing. Copy .env.example to .env, add your project URL and public key, then restart `npx expo start`.'
  );
}

// During web server rendering there is no `window`, so skip storage there.
const canUseStorage = Platform.OS !== 'web' || typeof window !== 'undefined';

// Typed database helpers come later (generated from the live schema).
export const supabase = createClient(
  isSupabaseConfigured ? supabaseUrl : 'https://placeholder.supabase.co',
  isSupabaseConfigured ? supabaseAnonKey : 'placeholder-key',
  {
    auth: {
      storage: canUseStorage ? AsyncStorage : undefined,
      autoRefreshToken: true,
      persistSession: canUseStorage,
      detectSessionInUrl: false,
    },
  }
);

// Keep the login session fresh only while the app is open on screen.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}

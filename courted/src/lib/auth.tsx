import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { fetchMyPhotoUrls, fetchMyProfile, friendly, signInFromLink, toMyProfile, type DbProfile } from '@/lib/account';
import { useApp } from '@/lib/store';
import { supabase } from '@/lib/supabase';

type AuthCtx = {
  session: Session | null;
  profile: DbProfile | null;
  loading: boolean;
  /** Problem signing in from an email link, shown on the sign in screen. */
  linkError: string | null;
  /** Birthday entered at sign up, used when the profile is first saved. */
  pendingBirthdate: string | null;
  setPendingBirthdate: (d: string | null) => void;
  refreshProfile: () => Promise<DbProfile | null>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

/** Keeps the signed in user and their saved profile in sync with the app. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const { updateMe } = useApp();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<DbProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [pendingBirthdate, setPendingBirthdate] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);

  const refreshProfile = useCallback(async () => {
    try {
      const p = await fetchMyProfile();
      setProfile(p);
      if (p) updateMe(toMyProfile(p, await fetchMyPhotoUrls(p.id)), p.onboarded);
      return p;
    } catch {
      return null;
    }
  }, [updateMe]);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      setSession(data.session);
      if (data.session) await refreshProfile();
      if (alive) setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (!s) setProfile(null);
    });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, [refreshProfile]);

  // Email login links open the app; sign in from whatever URL brought us here.
  useEffect(() => {
    const handle = async (url: string | null) => {
      if (!url || !/access_token|[?&]code=|error_description/.test(url)) return;
      setLoading(true);
      try {
        if (await signInFromLink(url)) {
          const { data } = await supabase.auth.getSession();
          setSession(data.session);
          await refreshProfile();
          setLinkError(null);
        }
      } catch (e) {
        setLinkError(friendly(e));
      } finally {
        setLoading(false);
      }
    };
    Linking.getInitialURL().then(handle);
    const sub = Linking.addEventListener('url', ({ url }) => handle(url));
    return () => sub.remove();
  }, [refreshProfile]);

  const value = useMemo<AuthCtx>(() => ({
    session,
    profile,
    loading,
    linkError,
    pendingBirthdate,
    setPendingBirthdate,
    refreshProfile,
    signOut: async () => { await supabase.auth.signOut(); setProfile(null); },
  }), [session, profile, loading, linkError, pendingBirthdate, refreshProfile]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth must be used inside AuthProvider');
  return c;
}

// Talking to the real backend for accounts and profiles.
// Everything here is protected by the database's row level security:
// a user can only ever read or write their own profile and photos.

import * as Linking from 'expo-linking';
import * as Location from 'expo-location';

import { supabase } from '@/lib/supabase';
import type { LocationId, MyProfile } from '@/types/models';

export type DbProfile = {
  id: string;
  name: string;
  gender: MyProfile['gender'];
  meet: MyProfile['meet'];
  level: NonNullable<MyProfile['level']>;
  hub_id: LocationId | null;
  home_clubs: string[];
  availability: MyProfile['availability'];
  in_town_until: string | null;
  next_stop: string | null;
  bio: string;
  instagram: string | null;
  onboarded: boolean;
  verified: boolean;
  id_verified: boolean;
  is_admin: boolean;
};

const HUB_CENTRES: Record<LocationId, { lat: number; lng: number }> = {
  samui: { lat: 9.512, lng: 100.013 },
  canggu: { lat: -8.649, lng: 115.138 },
};

const allowPickIsland = process.env.EXPO_PUBLIC_ALLOW_PICK_ISLAND === 'true';

/**
 * Sign in on/off switch. Off (the default) = preview mode: no email sign in,
 * nothing is saved to Supabase, the app runs on this phone only.
 * Turn on with EXPO_PUBLIC_REQUIRE_LOGIN=true when accounts are ready.
 */
export const LOGIN_ENABLED = process.env.EXPO_PUBLIC_REQUIRE_LOGIN === 'true';

/** Friendly text for errors coming back from Supabase. */
export function friendly(e: unknown): string {
  const msg = (e as { message?: string })?.message ?? String(e);
  if (/rate limit|too many/i.test(msg)) return 'Too many tries. Wait a minute and try again.';
  if (/expired|invalid.*(otp|token)|token.*(expired|invalid)/i.test(msg)) return "That code didn't work. Check it or send a new one.";
  if (/network|fetch/i.test(msg)) return 'No connection. Check your internet and try again.';
  return msg;
}

export async function sendEmailCode(email: string) {
  // The email contains a code (once custom email templates are set up) and a link.
  // The link comes back into the app at /auth-callback and signs you in.
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, emailRedirectTo: Linking.createURL('/auth-callback') },
  });
  if (error) throw error;
}

/**
 * Sign in from the email link. Supabase sends you back to the app with either
 * tokens in the #fragment or a one time ?code= to exchange.
 * Returns true if this URL signed the user in.
 */
export async function signInFromLink(url: string): Promise<boolean> {
  const hash = url.includes('#') ? url.slice(url.indexOf('#') + 1) : '';
  const query = url.includes('?') ? url.slice(url.indexOf('?') + 1).split('#')[0] : '';
  const params = new URLSearchParams(hash || '');
  const q = new URLSearchParams(query);
  const err = params.get('error_description') ?? q.get('error_description');
  if (err) throw new Error(err.replace(/\+/g, ' '));
  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');
  if (access_token && refresh_token) {
    const { error } = await supabase.auth.setSession({ access_token, refresh_token });
    if (error) throw error;
    return true;
  }
  const code = q.get('code');
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw error;
    return true;
  }
  return false;
}

export async function verifyEmailCode(email: string, token: string) {
  const { data, error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
  if (error) throw error;
  return data.session;
}

export async function fetchMyProfile(): Promise<DbProfile | null> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id,name,gender,meet,level,hub_id,home_clubs,availability,in_town_until,next_stop,bio,instagram,onboarded,verified,id_verified,is_admin')
    .eq('id', u.user.id)
    .maybeSingle();
  if (error) throw error;
  return data as DbProfile | null;
}

/** Signed links (valid 1 hour) for my own photos, in order. */
export async function fetchMyPhotoUrls(userId: string): Promise<string[]> {
  const { data } = await supabase.from('photos').select('path,position').eq('user_id', userId).order('position');
  if (!data?.length) return [];
  const { data: signed } = await supabase.storage.from('photos').createSignedUrls(data.map((p) => p.path), 3600);
  return (signed ?? []).flatMap((s) => (s.signedUrl ? [s.signedUrl] : []));
}

/**
 * Save onboarding. New users insert their profile (with birthday, checked
 * 18+ by the server); returning users update only the fields they may change.
 */
export async function saveProfile(me: MyProfile, birthdate: string | null) {
  const { data: u } = await supabase.auth.getUser();
  const uid = u.user?.id;
  if (!uid) throw new Error('Please sign in again');

  const editable = {
    name: me.name.trim(),
    gender: me.gender,
    meet: me.meet,
    home_clubs: me.homeClubs,
    availability: me.availability,
    in_town_until: me.inTownUntil,
    next_stop: me.nextStop.trim() || null,
    bio: me.bio.trim(),
    instagram: me.instagram.trim() || null,
    relationship: me.relationship,
    onboarded: true,
  };

  const existing = await fetchMyProfile();
  if (existing) {
    const { error } = await supabase.from('profiles').update(editable).eq('id', uid);
    if (error) throw error;
  } else {
    if (!birthdate) throw new Error('Add your birthday first');
    const { error } = await supabase.from('profiles').insert({ id: uid, birthdate, level: me.level ?? 'beginner', ...editable });
    if (error) throw error;
  }

  await saveLocation(me.location);
  await savePhotos(uid, me.photos);
}

/** GPS -> server picks the island. While testing you can fall back to the island you chose. */
async function saveLocation(picked: LocationId) {
  let coords: { lat: number; lng: number } | null = null;
  const perm = await Location.requestForegroundPermissionsAsync();
  if (perm.granted) {
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
  } else if (!allowPickIsland) {
    throw new Error('We need your location to show players near you. You can turn it on in Settings.');
  }

  if (coords) {
    const { error } = await supabase.rpc('set_my_location', coords);
    if (!error) return;
    if (!allowPickIsland) throw error;
  }
  // Testing fallback: pretend to be in the middle of the chosen island.
  const { error } = await supabase.rpc('set_my_location', HUB_CENTRES[picked]);
  if (error) throw error;
}

/** Upload new photos to the private bucket and save their order. */
async function savePhotos(uid: string, photos: string[]) {
  const { data: current } = await supabase.from('photos').select('path').eq('user_id', uid);
  const paths: string[] = [];
  for (const [i, uri] of photos.entries()) {
    if (uri.startsWith('http')) {
      // Already uploaded (signed link): keep its storage path.
      const keep = current?.find((c) => uri.includes(encodeURI(c.path)) || uri.includes(c.path));
      if (keep) paths.push(keep.path);
      continue;
    }
    const body = await (await fetch(uri)).arrayBuffer();
    const path = `${uid}/${Date.now()}_${i}.jpg`;
    const { error } = await supabase.storage.from('photos').upload(path, body, { contentType: 'image/jpeg' });
    if (error) throw error;
    paths.push(path);
  }

  await supabase.from('photos').delete().eq('user_id', uid);
  if (paths.length) {
    const { error } = await supabase.from('photos').insert(paths.map((path, position) => ({ user_id: uid, path, position })));
    if (error) throw error;
  }
  const removed = (current ?? []).map((c) => c.path).filter((p) => !paths.includes(p));
  if (removed.length) await supabase.storage.from('photos').remove(removed);
}

export function toMyProfile(p: DbProfile, photos: string[]): Partial<MyProfile> {
  return {
    name: p.name,
    gender: p.gender,
    meet: p.meet,
    level: p.level,
    location: p.hub_id ?? 'samui',
    homeClubs: p.home_clubs,
    availability: p.availability,
    inTownUntil: p.in_town_until,
    nextStop: p.next_stop ?? '',
    bio: p.bio,
    instagram: p.instagram ?? '',
    photos,
    verified: p.verified,
    idVerified: p.id_verified,
  };
}

/** Switch between dating (single) and doubles with a partner. The server unlinks both people when going back to single. */
export async function saveRelationship(relationship: 'single' | 'couple') {
  if (!LOGIN_ENABLED) return;
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return;
  const { error } = await supabase.from('profiles').update({ relationship }).eq('id', u.user.id);
  if (error) throw error;
}

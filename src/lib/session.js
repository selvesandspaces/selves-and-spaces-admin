import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import { isStaff, primaryRole } from '@/lib/access';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Asks the backend who the token belongs to; the roles come from the API, not the client.
// status: 'ok' | 'unauthorized' (token rejected) | 'unreachable' (network error, timeout or 5xx)
export async function fetchMe(accessToken) {
  try {
    const res = await fetch(`${API_URL}/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) return { status: 'ok', me: await res.json() };
    if (res.status === 401 || res.status === 403) return { status: 'unauthorized' };
    return { status: 'unreachable' };
  } catch {
    return { status: 'unreachable' };
  }
}

// state: 'anon' (no valid session) | 'forbidden' (signed in, but not staff)
//      | 'unreachable' (API down, so the role can't be checked) | 'ok' (with `user`)
export const getSessionState = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { state: 'anon' };
  const profileName = data.claims.user_metadata?.name;
  // Whether this person has finished (or skipped) the first-time tutorial; see tutorialActions.js.
  const tutorialDone = data.claims.user_metadata?.tutorial_done === true;

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) return { state: 'anon' };

  const result = await fetchMe(token);
  if (result.status === 'unreachable') return { state: 'unreachable' };
  if (result.status === 'unauthorized') return { state: 'anon' };

  const { me } = result;
  if (!isStaff(me.roles)) return { state: 'forbidden' };

  return {
    state: 'ok',
    user: {
      id: me.id,
      email: me.email,
      name: profileName || me.email?.split('@')[0] || 'Admin',
      roles: me.roles,
      role: primaryRole(me.roles),
      tutorialDone,
    },
  };
});

// Cheap check for Server Actions: a verified token whose role is one of `allowed`. The backend still
// enforces roles on every call; this stops callers without the role early.
export async function hasRole(...allowed) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const roles = data?.claims?.app_metadata?.roles ?? [];
  return roles.some((r) => allowed.includes(r));
}

// The verified staff member, or null.
export async function getSession() {
  const s = await getSessionState();
  return s.state === 'ok' ? s.user : null;
}

// Name, phone and address from the token's user_metadata (where PATCH /users/me stores them). Reading
// it here works for every staff role; GET /users/{id} is admin-only. Refreshed after each save.
export async function getProfile() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const m = data?.claims?.user_metadata ?? {};
  const a = m.address;
  return {
    name: m.name ?? '',
    phone: m.phone ?? '',
    address: a
      ? {
          line1: a.line1 ?? '',
          line2: a.line2 ?? '',
          city: a.city ?? '',
          state: a.state ?? '',
          postalCode: a.postal_code ?? '',
          country: a.country ?? '',
        }
      : null,
  };
}

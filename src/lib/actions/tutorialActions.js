'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { hasRole } from '@/lib/session';
import { STAFF_ROLES } from '@/lib/access';

// Stores whether this person has finished the tutorial as `user_metadata.tutorial_done`. The flag is
// read from the verified token claims (see getSessionState), so the token is re-issued after a change.
// Errors are returned, not thrown (Server Action errors are masked in production).
export async function setTutorialAction(enabled) {
  if (!(await hasRole(...STAFF_ROLES))) {
    return { ok: false, error: 'Your session has expired. Please sign in again.' };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ data: { tutorial_done: !enabled } });
  if (error) return { ok: false, error: 'Could not save this setting. Please try again.' };

  // If the refresh fails the choice is still saved; the next sign-in picks it up.
  await supabase.auth.refreshSession();
  revalidatePath('/', 'layout');
  return { ok: true };
}

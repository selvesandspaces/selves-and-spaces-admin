'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { setUserActive, updateProfile, inviteUser, changeUserRole } from '@/lib/services/userService';
import { hasRole } from '@/lib/session';
import { STAFF_ROLES } from '@/lib/access';

const EXPIRED = { ok: false, error: 'Your session has expired. Please sign in again.' };

export async function setUserActiveAction(id, active) {
  if (!(await hasRole('admin'))) return EXPIRED;
  try {
    const user = await setUserActive(id, active);
    revalidatePath('/settings', 'layout');
    return { ok: true, data: user };
  } catch (err) {
    return { ok: false, error: err.message || 'Could not update the account.' };
  }
}

// `changes` holds only the fields to set: { name?, phone?, address? }.
export async function updateProfileAction(changes) {
  if (!(await hasRole(...STAFF_ROLES))) return EXPIRED;
  if (!changes || Object.keys(changes).length === 0) return { ok: false, error: 'Nothing to save.' };

  try {
    await updateProfile(changes);
  } catch (err) {
    return { ok: false, error: err.message || 'Could not save your profile.' };
  }

  // The name is read from the token's metadata, so re-issue it for the top bar to pick it up.
  const supabase = await createClient();
  await supabase.auth.refreshSession();
  revalidatePath('/', 'layout');
  return { ok: true };
}

// Admin only. 409 "already exists" comes back as the error message.
export async function inviteUserAction(input) {
  if (!(await hasRole('admin'))) return EXPIRED;
  try {
    const user = await inviteUser(input);
    revalidatePath('/settings', 'layout');
    return { ok: true, data: user };
  } catch (err) {
    return { ok: false, error: err.message || 'Could not send the invitation.' };
  }
}

export async function changeUserRoleAction(id, role) {
  if (!(await hasRole('admin'))) return EXPIRED;
  try {
    const user = await changeUserRole(id, role);
    revalidatePath('/settings', 'layout');
    return { ok: true, data: user };
  } catch (err) {
    return { ok: false, error: err.message || 'Could not change the role.' };
  }
}

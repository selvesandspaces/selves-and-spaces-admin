'use server';

import { revalidatePath } from 'next/cache';
import { updateMyStaffProfile, updateStaff } from '@/lib/services/staffService';
import { hasRole } from '@/lib/session';
import { STAFF_ROLES } from '@/lib/access';

const EXPIRED = { ok: false, error: 'Your session has expired. Please sign in again.' };

// Staff PATCH endpoints accept nulls, so unlike other forms a saved value can be cleared.
export async function updateMyStaffProfileAction(changes) {
  if (!(await hasRole(...STAFF_ROLES))) return EXPIRED;
  if (!changes || Object.keys(changes).length === 0) return { ok: false, error: 'Nothing to save.' };
  try {
    await updateMyStaffProfile(changes);
    revalidatePath('/settings', 'layout');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message || 'Could not save your profile.' };
  }
}

// Admin only: also supervisor and internal notes.
export async function updateStaffAction(id, changes) {
  if (!(await hasRole('admin'))) return EXPIRED;
  if (!changes || Object.keys(changes).length === 0) return { ok: false, error: 'Nothing to save.' };
  try {
    await updateStaff(id, changes);
    revalidatePath('/settings', 'layout');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message || 'Could not save this staff member.' };
  }
}

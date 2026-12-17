import { revalidatePath } from 'next/cache';
import { hasRole } from '@/lib/session';
import { friendlyError } from '@/lib/api/errors';

export const EXPIRED = { ok: false, error: 'Your session has expired. Please sign in again.' };

// The shared core of every Server Action: role check, try/catch, revalidate, and a result the UI can
// branch on. Errors are returned, not thrown (Server Action errors are masked in production). `status`
// lets forms refetch on 409 and map 422 to fields. `explain(err)` swaps in a custom message.
export async function runAction(roles, fn, { paths = [], explain = friendlyError } = {}) {
  if (!(await hasRole(...roles))) return EXPIRED;
  try {
    const data = await fn();
    for (const path of paths) revalidatePath(path, 'layout');
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: explain(err), status: err?.status ?? 0 };
  }
}

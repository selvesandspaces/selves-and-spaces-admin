import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import { can } from '@/lib/access';

// Call from a section's layout/page. A role without access is sent back to the dashboard.
// (getSession is cached per request, so this adds no extra API call.)
export async function requireArea(area) {
  const session = await getSession();
  if (!session) redirect('/login');
  if (!can(session.roles, area)) redirect('/');
  return session;
}

'use server';

import { runAction } from './runAction';
import { createLead, updateLead } from '@/lib/services/leadService';
import { AREAS } from '@/lib/access';

// Leads are for admin and coordinators. Errors are returned, not thrown.
const run = (fn, paths) => runAction(AREAS.leads, fn, { paths });

export async function createLeadAction(data) {
  return run(() => createLead(data), ['/leads']);
}

export async function updateLeadAction(id, data) {
  return run(() => updateLead(id, data), ['/leads']);
}

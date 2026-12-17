'use server';

import { runAction } from './runAction';
import {
  createClient,
  updateClient,
  assignTherapist,
  endAssignment,
} from '@/lib/services/clientService';
import { STAFF_ROLES, AREAS } from '@/lib/access';

// Errors are returned, not thrown (Server Action errors are masked in production).
const run = (roles, fn, paths) => runAction(roles, fn, { paths });

export async function createClientAction(data) {
  return run(STAFF_ROLES, () => createClient(data), ['/clients']);
}

export async function updateClientAction(id, data) {
  return run(STAFF_ROLES, () => updateClient(id, data), ['/clients']);
}

export async function assignTherapistAction(contactId, therapistId, reason) {
  return run(AREAS.assignments, () => assignTherapist(contactId, therapistId, reason), ['/clients', '/']);
}

export async function endAssignmentAction(assignmentId) {
  return run(AREAS.assignments, () => endAssignment(assignmentId), ['/clients', '/']);
}

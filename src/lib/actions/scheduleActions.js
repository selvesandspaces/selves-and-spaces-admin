'use server';

import { runAction, EXPIRED } from './runAction';
import { friendlyError } from '@/lib/api/errors';
import { getAssignments } from '@/lib/services/clientService';
import { getCases } from '@/lib/services/caseService';
import {
  createAppointment,
  updateAppointment,
  cancelAppointment,
  getNextFree,
  getAvailability,
  addBlock,
  deleteBlock,
} from '@/lib/services/scheduleService';
import { hasRole, getSession } from '@/lib/session';
import { STAFF_ROLES, AREAS } from '@/lib/access';

// The API reports clashes as 409 and a client not assigned to the therapist as 422; the client only
// receives the message text, so friendly wording is matched on it.
function friendly(message, ops) {
  if (/outside the therapist'?s working hours/i.test(message)) {
    return ops
      ? "That time is outside the therapist's working hours."
      : 'That time is outside your working hours. Pick a time within them, or ask a coordinator to book it.';
  }
  if (/overlaps another appointment/i.test(message)) return 'That time overlaps another appointment. Pick a different time.';
  if (/blocked this time/i.test(message)) return 'This time is blocked on the calendar. Pick a different time.';
  if (/Assign this client/i.test(message)) return 'Assign this client to the therapist before booking.';
  return message;
}

// Errors are returned, not thrown. A therapist never passes another person's id: the id is dropped
// for them and the API uses the signed-in therapist.
async function run(fn) {
  const ops = await hasRole(...AREAS.assignments);
  return runAction(STAFF_ROLES, () => fn(ops), {
    paths: ['/calendar', '/cases', '/'],
    explain: (err) => {
      const message = err.message || 'Something went wrong.';
      const text = friendly(message, ops);
      return text === message ? friendlyError(err) : text;
    },
  });
}

export async function createAppointmentAction(input) {
  return run((ops) =>
    createAppointment({
      ...input,
      therapistId: ops ? input.therapistId : undefined,
      overrideHours: ops ? input.overrideHours : false,
    })
  );
}

export async function updateAppointmentAction(id, input) {
  return run((ops) => updateAppointment(id, { ...input, overrideHours: ops ? input.overrideHours : false }));
}

export async function cancelAppointmentAction(id) {
  return run(() => cancelAppointment(id));
}

// Blocked time and busy intervals of one therapist (a therapist always gets their own), for
// the booking and reschedule clash checks. No client details.
export async function getAvailabilityAction({ therapistId, startAt, endAt }) {
  if (!(await hasRole(...STAFF_ROLES))) return EXPIRED;
  const ops = await hasRole(...AREAS.assignments);
  const session = await getSession();
  const id = ops ? therapistId : session?.id;
  if (!id) return { ok: false, error: 'Choose a therapist first.' };
  try {
    return { ok: true, data: await getAvailability(id, startAt, endAt) };
  } catch (err) {
    return { ok: false, error: err.message || 'Could not load availability.' };
  }
}

export async function getNextFreeAction({ step, minutes, bufferMinutes }) {
  if (!(await hasRole(...AREAS.assignments))) return EXPIRED;
  try {
    return { ok: true, data: await getNextFree({ step, minutes, bufferMinutes }) };
  } catch (err) {
    return { ok: false, error: err.message || 'Could not load availability.' };
  }
}

export async function addBlockAction(input) {
  return run(() => addBlock({ ...input, therapistId: undefined })); // always your own calendar
}

export async function deleteBlockAction(id) {
  return run(() => deleteBlock(id));
}

// A client's open cases, for choosing what a booking belongs to. Plain data only (no clinical ids).
export async function getOpenCasesAction(contactId) {
  if (!(await hasRole(...STAFF_ROLES))) return EXPIRED;
  try {
    const list = (await getCases({ contactId })).filter((c) => c.stage !== 'closed');
    return {
      ok: true,
      data: list.map(({ id, pathway, stage, therapistId, entitlements, assessmentCount, assessmentStage, assessmentDone, nextSessionDate }) => ({
        id, pathway, stage, therapistId, entitlements, assessmentCount, assessmentStage, assessmentDone, nextSessionDate,
      })),
    };
  } catch (err) {
    return { ok: false, status: err.status, error: friendlyError(err) };
  }
}

// Active therapist ids for a client, so the booking dialog can ask for an assignment up front. A
// therapist only sees their own; `selfId` is the signed-in therapist. Unreadable -> the server decides.
export async function getActiveAssignmentsAction(contactId) {
  if (!(await hasRole(...STAFF_ROLES))) return EXPIRED;
  const session = await getSession();
  try {
    const list = await getAssignments(contactId);
    return { ok: true, data: { ids: list.filter((a) => a.status === 'active').map((a) => a.therapistId), selfId: session?.id ?? '' } };
  } catch (err) {
    return { ok: false, status: err.status, error: friendlyError(err) };
  }
}

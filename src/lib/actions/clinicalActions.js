'use server';

import { runAction } from './runAction';
import { CLINICIAN_ROLES } from '@/lib/access';
import {
  createRecord, updateRecord, listNotes, addNote, reviseNote, getNoteHistory, KINDS,
} from '@/lib/services/clinicalService';
import { friendlyError } from '@/lib/api/errors';

function friendly(err) {
  const msg = err?.message || 'Something went wrong.';
  if (/already has a record/i.test(msg)) return 'That appointment already has a record. Open it from the list instead.';
  if (/not assigned/i.test(msg)) return 'That therapist is not assigned to this client.';
  if (/session note before completing/i.test(msg)) return 'Add a session note before marking the session completed.';
  if (/started/i.test(msg)) return 'Notes can be added once the session has started. Set the session to in progress or completed first.';
  if (/Invalid change/i.test(msg)) return `That status change is not allowed. ${msg.replace(/^Invalid change/i, '').replace(/[()]/g, '').trim()}`.trim();
  if (/only the recording/i.test(msg)) return 'Only the recording therapist can change this.';
  return friendlyError(err);
}

// Clinical records are for admin and therapists only. Errors are returned, not thrown.
// Completing a consultation closes its appointment and moves the case: refresh every place that shows them.
const run = (fn, contactId) =>
  runAction(['admin', ...CLINICIAN_ROLES], fn, {
    paths: contactId ? ['/calendar', '/cases', `/clients/${contactId}`, '/'] : [],
    explain: friendly,
  });

const validKind = (kind) => Object.hasOwn(KINDS, kind);
const BAD = { ok: false, error: 'Unknown record type.' };

export async function createRecordAction(kind, contactId, data) {
  if (!validKind(kind)) return BAD;
  // ConsultationCreate accepts recommended_next, so a consultation created already completed sends it in one request.
  const body = kind === 'consultation' ? data : { ...data, recommended_next: undefined };
  return run(() => createRecord(kind, { ...body, contact_id: contactId }), contactId, kind);
}

export async function updateRecordAction(kind, id, contactId, data) {
  if (!validKind(kind)) return BAD;
  return run(() => updateRecord(kind, id, data), contactId, kind);
}

export async function listNotesAction(sessionId) {
  return run(() => listNotes(sessionId));
}

export async function addNoteAction(sessionId, data) {
  return run(() => addNote(sessionId, data));
}

export async function reviseNoteAction(sessionId, noteGroup, data) {
  return run(() => reviseNote(sessionId, noteGroup, data));
}

export async function noteHistoryAction(sessionId, noteGroup) {
  return run(() => getNoteHistory(sessionId, noteGroup));
}

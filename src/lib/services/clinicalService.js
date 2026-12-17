import { apiGet, apiGetAll, apiPatch, apiPost } from '@/lib/api/client';
import { getTherapists, getAssignments } from '@/lib/services/clientService';

// Clinical data is deliberately NOT wrapped in react cache(): every request reads fresh, and nothing
// is shared between users. Rows are returned as the API sends them (snake_case):
//   consultation { id, contact_id, therapist_id, appointment_id, consultation_date, status, duration_minutes,
//     consultation_type, notes, outcome, follow_up_recommendation, created_at, updated_at }
//   assessment   { ..., assessment_date, status, assessment_category, details, findings, recommendations }
//   session      { ..., start_at, end_at, status, session_type, progress, recommendations, next_session_date, attended }
//   note         { id, note_group, revision, session_id, author_id, summary, observations, activities_performed,
//     progress, recommendations, follow_up_required, private_notes (null unless author/admin), created_at }
export const KINDS = {
  consultation: { plural: 'consultations' },
  assessment: { plural: 'assessments' },
  session: { plural: 'sessions' },
};

const plural = (kind) => KINDS[kind].plural;

export function listRecords(kind, contactId) {
  return apiGetAll(`/contacts/${encodeURIComponent(contactId)}/${plural(kind)}`);
}

// Every client's records of one kind: all for the admin, only the therapist's own for a therapist.
export function listAllRecords(kind) {
  return apiGetAll(`/${plural(kind)}`);
}

export async function getRecord(kind, id) {
  try {
    return await apiGet(`/${plural(kind)}/${encodeURIComponent(id)}`);
  } catch (err) {
    if (err?.status === 404) return null;
    throw err;
  }
}

export function createRecord(kind, data) {
  return apiPost(`/${plural(kind)}`, data);
}

export function updateRecord(kind, id, data) {
  return apiPatch(`/${plural(kind)}/${encodeURIComponent(id)}`, data);
}

// --- session notes ---------------------------------------------------------------------------

export function listNotes(sessionId) {
  return apiGet(`/sessions/${encodeURIComponent(sessionId)}/notes`);
}

export function addNote(sessionId, data) {
  return apiPost(`/sessions/${encodeURIComponent(sessionId)}/notes`, data);
}

// Creates a new revision; the earlier text stays in the history.
export function reviseNote(sessionId, noteGroup, data) {
  return apiPatch(`/sessions/${encodeURIComponent(sessionId)}/notes/${encodeURIComponent(noteGroup)}`, data);
}

export function getNoteHistory(sessionId, noteGroup) {
  return apiGet(`/sessions/${encodeURIComponent(sessionId)}/notes/${encodeURIComponent(noteGroup)}/history`);
}

// --- appointments of one client --------------------------------------------------------------

// AppointmentOut: { id, contact_id, contact_name, therapist_id, appointment_type, start_at, end_at,
//   status, notes, ... }. About -6..+6 months, fetched as consecutive 60-day windows because the API
//   rejects ranges over 62 days. Any failing window rethrows its error. Newest first.
export async function getContactAppointments(contactId) {
  const DAY = 24 * 3600 * 1000;
  const WINDOW = 60 * DAY;
  const now = Date.now();
  const id = encodeURIComponent(contactId);
  const windows = [];
  for (let i = -3; i < 3; i += 1) windows.push([now + i * WINDOW, now + (i + 1) * WINDOW]);
  const results = await Promise.all(
    windows.map(([from, to]) => {
      const start = encodeURIComponent(new Date(from).toISOString());
      const end = encodeURIComponent(new Date(to).toISOString());
      return apiGet(`/calendar?contact_id=${id}&start=${start}&end=${end}&limit=500`);
    }),
  );
  const byId = new Map();
  for (const row of results.flat()) byId.set(row.id, row);
  return [...byId.values()].sort((a, b) => new Date(b.start_at) - new Date(a.start_at));
}

// --- helpers for the record pages ------------------------------------------------------------

// Therapist names for admin only (everyone else gets []). `options` are those actively assigned to the client,
// for the admin's "recording therapist" choice.
export async function getTherapistNames(session, contactId) {
  if (!session.roles.includes('admin')) return { all: [], options: [] };
  const [all, assignments] = await Promise.all([
    getTherapists().catch(() => []),
    getAssignments(contactId).catch(() => []),
  ]);
  const active = new Set(assignments.filter((a) => a.status === 'active').map((a) => a.therapistId));
  return { all, options: all.filter((t) => active.has(t.id)).map((t) => ({ id: t.id, name: t.name })) };
}

// 'You' for the current user, the name for admin, else undefined.
export const therapistNamer = (session, all) => (id) => (id === session.id ? 'You' : all.find((t) => t.id === id)?.name);

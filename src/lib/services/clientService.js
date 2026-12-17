import { cache } from 'react';
import { apiGet, apiGetAll, apiPatch, apiPost } from '@/lib/api/client';

// Clients are the API's "contacts". Managers get them without clinical fields, and a therapist only
// ever receives the contacts assigned to them; the backend enforces both.

// API (ContactOut): { id, full_name, email, phone, date_of_birth, age, address, status, caseload_type,
//   backup_contact_name/_phone/_relationship, presenting_concerns, referred_to_id,
//   assessment_recommendations_provided, clinician_recommendations, source_lead_id, created_by,
//   created_at, updated_at }
function fromApi(c) {
  return {
    id: c.id,
    name: c.full_name,
    email: c.email ?? '',
    phone: c.phone ?? '',
    dateOfBirth: c.date_of_birth ?? '',
    age: c.age ?? null,
    address: c.address ?? '',
    status: c.status,
    caseloadType: c.caseload_type ?? '',
    backupName: c.backup_contact_name ?? '',
    backupPhone: c.backup_contact_phone ?? '',
    backupRelationship: c.backup_contact_relationship ?? '',
    presentingConcerns: c.presenting_concerns ?? '',
    referredToId: c.referred_to_id ?? '',
    assessmentProvided: !!c.assessment_recommendations_provided,
    clinicianRecommendations: c.clinician_recommendations ?? '',
    sourceLeadId: c.source_lead_id ?? '',
    createdAt: c.created_at,
  };
}

// De-duped within a request, so a layout and the dashboard share one fetch.
export const getClients = cache(async () => {
  const raw = await apiGetAll('/contacts');
  return raw.map(fromApi);
});

export async function getClient(id) {
  try {
    return fromApi(await apiGet(`/contacts/${id}`));
  } catch (err) {
    if (err?.status === 404) return null;
    throw err;
  }
}

// `data` holds only the fields to send. The API ignores nulls on update, so a saved value can be
// changed but not cleared; callers leave unchanged or empty fields out.
export async function createClient(data) {
  return fromApi(await apiPost('/contacts', data));
}

export async function updateClient(id, data) {
  return fromApi(await apiPatch(`/contacts/${id}`, data));
}

// --- assignments and therapists -------------------------------------------------------------

function assignmentFromApi(a) {
  return {
    id: a.id,
    contactId: a.contact_id,
    therapistId: a.therapist_id,
    assignedBy: a.assigned_by ?? '',
    startedAt: a.assignment_start,
    endedAt: a.assignment_end,
    status: a.status,
    reason: a.reason ?? '',
  };
}

export async function getAssignments(contactId) {
  return (await apiGet(`/contacts/${contactId}/assignments`)).map(assignmentFromApi);
}

// Admin and manager only.
export async function getActiveAssignments() {
  return (await apiGetAll('/assignments?status=active')).map(assignmentFromApi);
}

export async function assignTherapist(contactId, therapistId, reason) {
  return assignmentFromApi(
    await apiPost('/assignments', { contact_id: contactId, therapist_id: therapistId, reason: reason || null })
  );
}

export async function endAssignment(id) {
  return assignmentFromApi(await apiPost(`/assignments/${id}/end`));
}

// Admin and manager only. activeClients = number of active assignments.
// `forStep` ('consultation' | 'therapy' | 'assessment') lists who may take that step; the admin is included
// where allowed. Without it: clinicians only.
export const getTherapists = cache(async (forStep = '') => {
  const raw = await apiGet(forStep ? `/therapists?for_step=${forStep}` : '/therapists');
  return raw.map((t) => ({
    id: t.id,
    email: t.email ?? '',
    name: t.name || t.email || 'Therapist',
    phone: t.phone ?? '',
    role: t.role ?? '',
    activeClients: t.active_clients ?? 0,
  }));
});

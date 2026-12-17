import { cache } from 'react';
import { apiGet, apiGetAll, apiPatch, apiPost } from '@/lib/api/client';

// API (CaseOut): { id, lead_id, contact_id, pathway, stage, triage_notes, coordinator_id, therapist_id,
//   closed_reason, closed_at, payment_status (current step), steps[{step, payment_status, paid_at, amount, note,
//   sessions_allowed}], sessions_allowed, sessions_used, next_appointment{id, start_at, appointment_type},
//   consultation_id, recommendation_id, recommendation_kind, recommended_next, recommendation_status, ... }
export function fromApi(c) {
  return {
    id: c.id,
    leadId: c.lead_id ?? '',
    contactId: c.contact_id,
    pathway: c.pathway,
    stage: c.stage,
    triageNotes: c.triage_notes ?? '',
    coordinatorId: c.coordinator_id ?? '',
    coordinatorName: c.coordinator_name ?? '',
    therapistId: c.therapist_id ?? '',
    assessmentCoordinatorId: c.assessment_coordinator_id ?? '', // the consultant (or admin) assessments are billed under
    closedReason: c.closed_reason ?? '',
    paymentStatus: c.payment_status ?? '',
    steps: (c.steps ?? []).map((s) => ({
      step: s.step,
      paymentStatus: s.payment_status,
      paidAt: s.paid_at ?? '',
      amount: s.amount ?? '',
      note: s.note ?? '',
      sessionsAllowed: s.sessions_allowed ?? null,
    })),
    sessionsAllowed: c.sessions_allowed ?? null,
    sessionsUsed: c.sessions_used ?? 0,
    // What the case has paid for, counted from its paid or waived invoice lines: [{ category, paid, booked, remaining, paymentStatus }].
    entitlements: (c.entitlements ?? []).map((e) => ({
      category: e.category, paid: e.paid, booked: e.booked, remaining: e.remaining, paymentStatus: e.payment_status,
    })),
    assessmentCount: c.assessment_count ?? 3, // numbered assessments planned before the review (the review is one more stage)
    assessmentStage: c.assessment_stage ?? null, // the stage the next assessment booking will be
    assessmentDone: c.assessment_done ?? 0,
    nextAppointment: c.next_appointment
      ? { id: c.next_appointment.id, startAt: c.next_appointment.start_at, type: c.next_appointment.appointment_type }
      : null,
    nextSessionDate: c.next_session_date ?? '', // the therapist's suggested next therapy session, until it is booked
    consultationId: c.consultation_id ?? '',
    recommendationKind: c.recommendation_kind ?? '',
    recommendedNext: c.recommended_next ?? '',
    recommendationStatus: c.recommendation_status ?? '',
    createdAt: c.created_at,
    updatedAt: c.updated_at,
  };
}

// Not cached across requests: case state changes as the clinic works.
export async function getCases({ stage, contactId, paymentStatus } = {}) {
  const params = new URLSearchParams();
  if (stage) params.set('stage', stage);
  if (paymentStatus) params.set('payment_status', paymentStatus);
  if (contactId) params.set('contact_id', contactId);
  const qs = params.toString();
  return (await apiGetAll(`/cases${qs ? `?${qs}` : ''}`)).map(fromApi);
}

// Per-request dedupe only (layout + page can both ask). Null when the case doesn't exist.
export const getCase = cache(async (id) => {
  try {
    return fromApi(await apiGet(`/cases/${id}`));
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
});

// Triage decision: exactly one of leadId (first contact) or contactId (an existing client's new journey).
export async function openCase({ leadId, contactId, pathway, triageNotes }) {
  const body = { pathway };
  if (leadId) body.lead_id = leadId;
  else if (contactId) body.contact_id = contactId;
  const notes = triageNotes?.trim();
  if (notes) body.triage_notes = notes;
  return fromApi(await apiPost('/cases', body));
}

// decision: 'confirm' | 'decline'; therapistId optionally assigns who takes the next step (not an assessment, which
// needs assessmentCoordinatorId instead).
export async function confirmNext(caseId, { decision, therapistId, assessmentCoordinatorId } = {}) {
  const body = { decision };
  if (therapistId) body.therapist_id = therapistId;
  if (assessmentCoordinatorId) body.assessment_coordinator_id = assessmentCoordinatorId;
  return fromApi(await apiPost(`/cases/${caseId}/confirm-next`, body));
}

// Ends a case; the API also cancels its active bookings.
export async function closeCase(caseId, reason) {
  return fromApi(await apiPost(`/cases/${caseId}/close`, { reason: reason.trim() }));
}

// Drop or add numbered assessments before the review. The API refuses to go below what is already booked,
// and to change the plan once the review is booked (409).
export async function setAssessmentPlan(caseId, count) {
  return fromApi(await apiPatch(`/cases/${caseId}/assessment-plan`, { assessment_count: count }));
}

// Who the case's assessment invoices are billed under: a consultant or the admin. The person who handles each
// assessment is chosen per booking (the appointment's therapist).
export async function setAssessmentCoordinator(caseId, userId) {
  return fromApi(await apiPatch(`/cases/${caseId}/assessment-coordinator`, { assessment_coordinator_id: userId }));
}

// After the assessment is done the coordinator moves the case on by hand: next = 'therapy' | 'none' (closes it).
export async function startNextStep(caseId, { next, therapistId } = {}) {
  const body = { next };
  if (therapistId) body.therapist_id = therapistId;
  return fromApi(await apiPost(`/cases/${caseId}/next-step`, body));
}

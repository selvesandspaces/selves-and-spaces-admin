'use server';

import { runAction } from './runAction';
import { openCase, confirmNext, closeCase, setAssessmentPlan, setAssessmentCoordinator, startNextStep } from '@/lib/services/caseService';
import { AREAS } from '@/lib/access';

// Confirming the next step is for admin and coordinators; opening a case is also open to clinicians.
// Errors are returned, not thrown.
const PATHS = { paths: ['/cases', '/leads', '/clients', '/'] };
const run = (fn) => runAction(AREAS.casesManage, fn, PATHS);

// data: { leadId | contactId, pathway, triageNotes }. Any staff clinician, coordinator or admin (the API checks too).
export async function openCaseAction(data) {
  return runAction(AREAS.casesOpen, () => openCase(data), PATHS);
}

// data: { decision: 'confirm' | 'decline', therapistId? }
export async function confirmNextAction(caseId, data) {
  return run(() => confirmNext(caseId, data));
}

// Admin, managers and the client's own therapist may close a case (the API checks which).
export async function closeCaseAction(caseId, reason) {
  return runAction(AREAS.cases, () => closeCase(caseId, reason), { paths: ['/cases', '/calendar', '/clients', '/'] });
}

// Admin, managers and the client's own therapist may change the assessment plan (the API checks which).
export async function setAssessmentPlanAction(caseId, count) {
  return runAction(AREAS.cases, () => setAssessmentPlan(caseId, count), { paths: ['/cases', '/calendar', '/clients', '/assessments'] });
}

// userId: a consultant or the admin. Assessment invoices are always issued under them.
export async function setAssessmentCoordinatorAction(caseId, userId) {
  return run(() => setAssessmentCoordinator(caseId, userId));
}

// data: { next: 'therapy' | 'none', therapistId? }: what happens once the assessment is done.
export async function startNextStepAction(caseId, data) {
  return run(() => startNextStep(caseId, data));
}

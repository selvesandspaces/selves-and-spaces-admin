import { PATHWAY_LABELS, CASE_STAGE_LABELS } from '@/lib/api/enums';
import { formatDateTime, formatDate, istDateKey } from '@/lib/utils';

const RECORD_STATUSES = ['scheduled', 'completed', 'cancelled', 'no_show'];
const SESSION_STATUSES = ['scheduled', 'in_progress', 'completed', 'cancelled', 'no_show'];
// The "Type" of a consultation or session is one of these (older free-text values are still shown).
const TYPE_OPTIONS = [
  { value: 'Consultation', label: 'Consultation' },
  { value: 'Therapy', label: 'Therapy' },
  { value: 'Assessment', label: 'Assessment' },
];
const label = (s) => s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ');
const statusOptions = (list) => list.map((s) => ({ value: s, label: label(s) }));

// Field types: text, select, textarea, number, date, bool. `limit` mirrors the API's max length.
export const RECORD_KINDS = {
  consultation: {
    title: 'Consultation',
    plural: 'Consultations',
    tab: 'consultations',
    dates: [{ key: 'consultation_date', label: 'Date and time' }],
    primary: 'consultation_date',
    statuses: statusOptions(RECORD_STATUSES),
    fields: [
      { key: 'consultation_type', label: 'Type', type: 'select', options: TYPE_OPTIONS, limit: 100 },
      { key: 'duration_minutes', label: 'Duration (minutes)', type: 'number', min: 1, max: 480 },
      { key: 'notes', label: 'Notes', type: 'textarea', limit: 20000, rows: 5 },
      { key: 'outcome', label: 'Outcome', type: 'textarea', limit: 5000 },
      { key: 'follow_up_recommendation', label: 'Follow-up recommendation', type: 'textarea', limit: 5000 },
    ],
    summary: (r) => r.consultation_type || null,
  },
  assessment: {
    title: 'Assessment',
    plural: 'Assessments',
    tab: 'assessments',
    dates: [{ key: 'assessment_date', label: 'Date and time' }],
    primary: 'assessment_date',
    statuses: statusOptions(RECORD_STATUSES),
    // No clinical content is collected for an assessment: it is a booked session with a handler and a status.
    fields: [],
    summary: () => null,
  },
  session: {
    title: 'Session',
    plural: 'Sessions',
    tab: 'sessions',
    dates: [
      { key: 'start_at', label: 'Starts' },
      { key: 'end_at', label: 'Ends' },
    ],
    primary: 'start_at',
    // The API only accepts "scheduled" when creating a session.
    statuses: statusOptions(SESSION_STATUSES),
    createStatuses: statusOptions(['scheduled']),
    fields: [
      { key: 'next_session_date', label: 'Next session date', type: 'date' },
    ],
    summary: (r) => (r.next_session_date ? `Next: ${formatDate(r.next_session_date)}` : null),
  },
};

// The access area that guards each kind: specialists and fellows do therapy only, so no consultations.
export const AREA_OF = { consultation: 'consultations', assessment: 'assessments', session: 'clinical' };

export const KIND_BY_TAB = Object.fromEntries(Object.entries(RECORD_KINDS).map(([k, v]) => [v.tab, k]));

export function recordWhen(kind, r) {
  const cfg = RECORD_KINDS[kind];
  const start = formatDateTime(r[cfg.primary]);
  return kind === 'session' ? `${start} – ${new Date(r.end_at).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })}` : start;
}

// IST wall-clock parts of an instant, for the date and time inputs.
export function toParts(iso) {
  if (!iso) return { date: '', time: '' };
  const time = new Date(iso).toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false, hour: '2-digit', minute: '2-digit' });
  return { date: istDateKey(iso), time };
}

// --- cases linked to records -----------------------------------------------------------------

export const caseIsOpen = (c) => c.stage !== 'closed';
export const caseLabel = (c) => `${PATHWAY_LABELS[c.pathway] ?? c.pathway} · ${CASE_STAGE_LABELS[c.stage] ?? c.stage}`;

// Which open cases a new record of this kind most plausibly belongs to.
const FITS = {
  consultation: (c) => c.stage === 'triaged' || c.stage === 'consultation_scheduled',
  assessment: (c) => c.stage === 'assessment' || c.pathway === 'assessment',
  session: (c) => c.stage === 'therapy' || c.pathway === 'therapy',
};

// Open cases only; the case to preselect is the single fitting one (otherwise the therapist chooses).
export function defaultCaseId(kind, cases) {
  const fitting = cases.filter(caseIsOpen).filter(FITS[kind]);
  return fitting.length === 1 ? fitting[0].id : '';
}

// Why "Post-consultation therapy" can't be offered for a case, or '' when it can.
export function postConsultationBlock(c) {
  if (!c) return 'Choose a case to link this session to a consultation.';
  if (!c.consultationId) return 'This case has no completed consultation.';
  if (c.recommendedNext !== 'therapy') return 'The consultation did not recommend therapy.';
  if (c.recommendationStatus === 'pending') return 'Waiting for the coordinator to confirm the therapy recommendation.';
  if (c.recommendationStatus !== 'confirmed') return 'The coordinator did not confirm the therapy recommendation.';
  return '';
}

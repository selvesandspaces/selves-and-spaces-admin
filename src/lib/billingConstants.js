// Plain data shared by client components (billingService.js is server-only).
export const SERVICE_CATEGORIES = [
  { value: 'consultation', label: 'Consultation' },
  { value: 'assessment', label: 'Assessment' },
  { value: 'therapy', label: 'Therapy' },
];

// "3 therapy sessions", "1 consultation", "the assessment plan": what an invoice (or its lines) lets a case book.
// An assessment service is one unit that unlocks the case's whole assessment plan, so it is never counted in stages.
export function coverageText(coverage) {
  return Object.entries(coverage)
    .map(([cat, n]) => (cat === 'assessment'
      ? 'the whole assessment plan'
      : cat === 'therapy' ? `${n} therapy ${n === 1 ? 'session' : 'sessions'}` : `${n} ${n === 1 ? 'consultation' : 'consultations'}`))
    .join(', ');
}

export const INVOICE_STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'draft', label: 'Draft' },
  { value: 'issued', label: 'Issued' },
  { value: 'partially_paid', label: 'Part paid' },
  { value: 'paid', label: 'Paid' },
  { value: 'cancelled', label: 'Cancelled' },
];

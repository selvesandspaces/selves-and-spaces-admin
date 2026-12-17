// Typed enums mirroring the backend's /openapi.json (app/cases, app/crm, app/scheduling, app/billing).
// Keep in sync when the schema changes. Plain module: safe on the server and in client components.

const freeze = (o) => Object.freeze({ ...o });

// Case journey stages. CASE_STAGE_ORDER is the tracker order (assessment/therapy/closed are terminal branches).
export const CASE_STAGES = freeze({
  TRIAGED: 'triaged',
  CONSULTATION_SCHEDULED: 'consultation_scheduled',
  CONSULTATION_DONE: 'consultation_done',
  AWAITING_CONFIRMATION: 'awaiting_confirmation',
  ASSESSMENT: 'assessment',
  ASSESSMENT_DONE: 'assessment_done',
  THERAPY: 'therapy',
  CLOSED: 'closed',
});
export const CASE_STAGE_LABELS = freeze({
  triaged: 'Triaged',
  consultation_scheduled: 'Consultation scheduled',
  consultation_done: 'Consultation done',
  awaiting_confirmation: 'Awaiting confirmation',
  assessment: 'Assessment',
  assessment_done: 'Assessment done',
  therapy: 'Therapy',
  closed: 'Closed',
});
export const CASE_STAGE_ORDER = Object.freeze([
  'triaged', 'consultation_scheduled', 'consultation_done', 'awaiting_confirmation', 'assessment', 'assessment_done', 'therapy', 'closed',
]);

// Each step of a case is paid (or waived) by hand before it can be booked.
export const PAYMENT_STATUS_LABELS = freeze({ unpaid: 'Unpaid', paid: 'Paid', waived: 'Waived' });

export const PATHWAYS = freeze({ CONSULTATION: 'consultation', ASSESSMENT: 'assessment', THERAPY: 'therapy' });
export const PATHWAY_LABELS = freeze({ consultation: 'Consultation', assessment: 'Assessment', therapy: 'Therapy' });

export const RECOMMENDED_NEXT = freeze({ ASSESSMENT: 'assessment', THERAPY: 'therapy', NONE: 'none' });
export const RECOMMENDED_NEXT_LABELS = freeze({ assessment: 'Assessment', therapy: 'Therapy', none: 'No further step' });

export const RECOMMENDATION_STATUS = freeze({ PENDING: 'pending', CONFIRMED: 'confirmed', DECLINED: 'declined' });
export const RECOMMENDATION_STATUS_LABELS = freeze({ pending: 'Pending', confirmed: 'Confirmed', declined: 'Declined' });

// Consultation and assessment records.
export const RECORD_STATUS_LABELS = freeze({ scheduled: 'Scheduled', completed: 'Completed', cancelled: 'Cancelled', no_show: 'No show' });

export const SESSION_STATUS = freeze({
  SCHEDULED: 'scheduled', IN_PROGRESS: 'in_progress', COMPLETED: 'completed', CANCELLED: 'cancelled', NO_SHOW: 'no_show',
});
export const SESSION_STATUS_LABELS = freeze({
  scheduled: 'Scheduled', in_progress: 'In progress', completed: 'Completed', cancelled: 'Cancelled', no_show: 'No show',
});

export const THERAPY_TYPE_LABELS = freeze({ direct: 'Direct', post_consultation: 'Post-consultation' });

export const APPOINTMENT_TYPE = freeze({ CONSULTATION: 'consultation', ASSESSMENT: 'assessment', THERAPY: 'therapy' });
export const APPOINTMENT_TYPE_LABELS = PATHWAY_LABELS;
export const APPOINTMENT_STATUS = freeze({
  SCHEDULED: 'scheduled', CONFIRMED: 'confirmed', COMPLETED: 'completed', CANCELLED: 'cancelled',
  RESCHEDULED: 'rescheduled', NO_SHOW: 'no_show',
});
export const APPOINTMENT_STATUS_LABELS = freeze({
  scheduled: 'Scheduled', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled',
  rescheduled: 'Rescheduled', no_show: 'No show',
});

// Statuses a user can pick on a lead. `converted` is set only by the convert action, never selectable.
export const LEAD_STATUS = freeze({
  NEW: 'new', CONTACTED: 'contacted', IN_QUALIFICATION: 'in_qualification', QUALIFIED: 'qualified', DISQUALIFIED: 'disqualified',
});
export const LEAD_STATUS_LABELS = freeze({
  new: 'Needs to be contacted', contacted: 'Contacted', in_qualification: 'In qualification', qualified: 'Qualified',
  disqualified: 'Disqualified', converted: 'Converted',
});

export const LEAD_SOURCE_LABELS = freeze({ direct_call: 'Direct call', whatsapp: 'WhatsApp' });

export const INVOICE_STATUS_LABELS = freeze({
  draft: 'Draft', issued: 'Issued', paid: 'Paid', partially_paid: 'Partially paid', overdue: 'Overdue', void: 'Void',
});

export const PREFERRED_COMMUNICATION = freeze({ EMAIL: 'email', PHONE: 'phone', WHATSAPP: 'whatsapp' });
export const PREFERRED_COMMUNICATION_LABELS = freeze({ email: 'Email', phone: 'Phone', whatsapp: 'WhatsApp' });

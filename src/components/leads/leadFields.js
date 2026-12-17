// Shared by LeadForm (create/edit page) and LeadDetail (inline edit).
export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const PHONE_RE = /^\+?[0-9][0-9 \-]{5,18}[0-9]$/;

export const COMMUNICATION = [
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'whatsapp', label: 'WhatsApp' },
];
export const SOURCES = [
  { value: 'direct_call', label: 'Direct call' },
  { value: 'whatsapp', label: 'WhatsApp' },
];
// `converted` is set only by the convert action.
export const STATUSES = [
  { value: 'new', label: 'Needs to be contacted' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'in_qualification', label: 'In qualification' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'disqualified', label: 'Disqualified' },
];

export const API_FIELDS = {
  name: 'full_name', email: 'email', phone: 'phone', source: 'source', serviceInterest: 'service_interest',
  enquiry: 'enquiry_description', preferredTime: 'preferred_time', preferredCommunication: 'preferred_communication',
  notes: 'notes', assignedManagerId: 'assigned_manager_id', status: 'qualification_status',
  disqualificationReason: 'disqualification_reason',
};
export const LIMITS = {
  name: 200, serviceInterest: 200, enquiry: 5000, preferredTime: 200, notes: 5000, disqualificationReason: 1000,
};

// A legacy free-text source stays selectable so editing doesn't lose it.
export function sourceOptionsFor(current) {
  return current && !SOURCES.some((o) => o.value === current) ? [...SOURCES, { value: current, label: current }] : SOURCES;
}

// Validate `fields` of `form` against the saved record `base` (null on create). Returns { field: message }.
export function validateLead(form, base, fields) {
  const v = (f) => String(form[f] ?? '').trim();
  const e = {};
  for (const f of fields) {
    if (f === 'name' && !v('name')) e.name = 'Name is required.';
    if (LIMITS[f] && v(f).length > LIMITS[f]) e[f] = `Use ${LIMITS[f].toLocaleString()} characters or fewer.`;
    if (base && f !== 'name' && f !== 'status' && !v(f) && String(base[f] ?? '').trim()) e[f] = 'Saved details can be changed but not removed.';
  }
  if (fields.includes('email') && v('email') && !EMAIL_RE.test(v('email'))) e.email = 'Enter a valid email address.';
  if (fields.includes('phone') && v('phone') && !PHONE_RE.test(v('phone'))) e.phone = 'Enter a valid phone number, e.g. +91 98765 43210.';
  if (fields.includes('status') && form.status === 'disqualified' && !v('disqualificationReason'))
    e.disqualificationReason = 'A reason is required to disqualify a lead.';
  return e;
}

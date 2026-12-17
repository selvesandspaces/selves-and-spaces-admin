import { cache } from 'react';
import { isNotFound } from '@/lib/api/errors';
import { apiGet, apiGetAll, apiPatch, apiPost } from '@/lib/api/client';

// Leads move through qualification; `converted` is set only by the convert action (a qualified lead
// becomes a client/contact) and then the status can't change.
export const LEAD_STATUSES = ['new', 'contacted', 'in_qualification', 'qualified', 'disqualified', 'converted'];

// API (LeadOut): { id, full_name, email, phone, source, service_interest, enquiry_description,
//   preferred_time, preferred_communication, qualification_status, disqualification_reason, notes,
//   assigned_manager_id, converted_contact_id, created_at, updated_at }
function fromApi(l) {
  return {
    id: l.id,
    name: l.full_name,
    email: l.email ?? '',
    phone: l.phone ?? '',
    source: l.source ?? '',
    serviceInterest: l.service_interest ?? '',
    enquiry: l.enquiry_description ?? '',
    preferredTime: l.preferred_time ?? '',
    preferredCommunication: l.preferred_communication ?? '',
    status: l.qualification_status,
    disqualificationReason: l.disqualification_reason ?? '',
    notes: l.notes ?? '',
    assignedManagerId: l.assigned_manager_id ?? '',
    convertedContactId: l.converted_contact_id ?? '',
    createdAt: l.created_at,
  };
}

// Converted leads are already clients, so the list leaves them out (a converted lead still opens by id).
export const getLeads = cache(async () => (await apiGetAll('/leads?exclude_converted=true')).map(fromApi));

export async function getLead(id) {
  try {
    return fromApi(await apiGet(`/leads/${id}`));
  } catch (err) {
    if (isNotFound(err)) return null;
    throw err;
  }
}

// `data` holds only fields to send; the API ignores nulls, so saved values can be changed, not cleared.
export async function createLead(data) {
  return fromApi(await apiPost('/leads', data));
}

export async function updateLead(id, data) {
  return fromApi(await apiPatch(`/leads/${id}`, data));
}

import { apiGet, apiGetAll, apiPatch, apiPost, apiDelete } from '@/lib/api/client';

export { getTherapists } from '@/lib/services/clientService';

export const APPOINTMENT_TYPES = ['consultation', 'assessment', 'therapy'];
export const APPOINTMENT_STATUSES = ['scheduled', 'confirmed', 'completed', 'cancelled', 'rescheduled', 'no_show'];

// API (AppointmentOut): { id, contact_id, case_id, contact_name, therapist_id, appointment_type, start_at, end_at,
//   status, created_by, notes, created_at, updated_at }. Datetimes are timezone-aware ISO strings.
function appointmentFromApi(a) {
  return {
    id: a.id,
    contactId: a.contact_id,
    caseId: a.case_id ?? '',
    contactName: a.contact_name ?? 'Client',
    therapistId: a.therapist_id,
    type: a.appointment_type,
    startAt: a.start_at,
    endAt: a.end_at,
    status: a.status,
    notes: a.notes ?? '',
  };
}

// API (AvailabilityOut): { id, therapist_id, day_of_week (0 = Monday), start_time 'HH:MM:SS', end_time,
//   effective_from, effective_until }
function hoursFromApi(h) {
  return {
    id: h.id,
    therapistId: h.therapist_id,
    dayOfWeek: h.day_of_week,
    startTime: String(h.start_time).slice(0, 5),
    endTime: String(h.end_time).slice(0, 5),
    effectiveFrom: h.effective_from ?? '',
    effectiveUntil: h.effective_until ?? '',
  };
}

function blockFromApi(b) {
  return { id: b.id, therapistId: b.therapist_id, startAt: b.start_at, endAt: b.end_at, reason: b.reason ?? '' };
}

const qs = (params) => {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') sp.set(k, v);
  return sp.toString();
};

// start/end: aware ISO strings, at most 62 days apart. A therapist only ever receives their own.
export async function getCalendar({ start, end, therapistId, contactId, status }) {
  const query = qs({ start, end, therapist_id: therapistId, contact_id: contactId, status });
  return (await apiGetAll(`/calendar?${query}`)).map(appointmentFromApi);
}

export async function getAppointment(id) {
  try {
    return appointmentFromApi(await apiGet(`/appointments/${encodeURIComponent(id)}`));
  } catch (err) {
    if (err?.status === 404) return null;
    throw err;
  }
}

// Open slots (business timezone) for one therapist between two 'YYYY-MM-DD' dates, at most 31 days.
// API returns [{ start_at, end_at }].
export async function getSlots({ therapistId, contactId, dateFrom, dateTo, minutes = 60, stepMinutes, bufferMinutes }) {
  const query = qs({
    therapist_id: therapistId,
    contact_id: contactId, // hides the times this client is already booked
    date_from: dateFrom,
    date_to: dateTo ?? dateFrom,
    minutes,
    step_minutes: stepMinutes,
    buffer_minutes: bufferMinutes, // free time kept before and after other bookings
  });
  const raw = await apiGet(`/scheduling/slots?${query}`);
  return raw.map((s) => ({ startAt: s.start_at, endAt: s.end_at }));
}

// Who may take a step ('consultation' | 'therapy' | 'assessment') and when each is next free: [{therapistId, nextFreeSlot}].
export async function getNextFree({ step, minutes = 60, bufferMinutes = 0 }) {
  const raw = await apiGet(`/scheduling/next-free?${qs({ step, minutes, buffer_minutes: bufferMinutes })}`);
  return raw.map((r) => ({ therapistId: r.therapist_id, nextFreeSlot: r.next_free_slot }));
}

// { therapistId, timezone, workingHours, blocks, busy } with `busy` as read-only intervals.
export async function getAvailability(therapistId, start, end) {
  const raw = await apiGet(`/therapists/${encodeURIComponent(therapistId)}/availability?${qs({ start, end })}`);
  return {
    therapistId: raw.therapist_id,
    timezone: raw.timezone,
    workingHours: (raw.working_hours ?? []).map(hoursFromApi),
    blocks: (raw.blocks ?? []).map(blockFromApi),
    busy: (raw.busy ?? []).map((i) => ({ startAt: i.start_at, endAt: i.end_at })),
  };
}

// Everyone's blocked time in a range, with whose it is: [{ id, therapistId, ownerName, mine, startAt, endAt, reason }].
export async function getAllBlocks(start, end) {
  const raw = await apiGet(`/availability/blocks?${qs({ start, end })}`);
  return raw.map((b) => ({ ...blockFromApi(b), ownerName: b.owner_name, mine: !!b.mine }));
}

// `therapistId` is required for admin/manager and must be omitted (or own) for a therapist.
export async function createAppointment({ contactId, therapistId, caseId, serviceId, type, startAt, endAt, notes, overrideHours }) {
  const body = { contact_id: contactId, appointment_type: type, start_at: startAt, end_at: endAt };
  if (caseId) body.case_id = caseId;
  if (serviceId) body.service_id = serviceId; // the API refuses a booking shorter than the service
  if (therapistId) body.therapist_id = therapistId;
  if (notes) body.notes = notes;
  if (overrideHours) body.override_hours = true;
  return appointmentFromApi(await apiPost('/appointments', body));
}

// Fields: startAt, endAt, status (confirmed|completed|cancelled|no_show), notes, overrideHours.
export async function updateAppointment(id, { startAt, endAt, status, notes, overrideHours }) {
  const body = {};
  if (startAt) body.start_at = startAt;
  if (endAt) body.end_at = endAt;
  if (status) body.status = status;
  if (notes) body.notes = notes;
  if (overrideHours) body.override_hours = true;
  return appointmentFromApi(await apiPatch(`/appointments/${encodeURIComponent(id)}`, body));
}

// Cancels (the API never deletes): the record stays and the slot is released.
export async function cancelAppointment(id) {
  return appointmentFromApi(await apiDelete(`/appointments/${encodeURIComponent(id)}`));
}

export async function addBlock({ therapistId, startAt, endAt, reason }) {
  const body = { start_at: startAt, end_at: endAt };
  if (therapistId) body.therapist_id = therapistId;
  if (reason) body.reason = reason;
  return blockFromApi(await apiPost('/availability/blocks', body));
}

export async function deleteBlock(id) {
  await apiDelete(`/availability/blocks/${encodeURIComponent(id)}`);
}

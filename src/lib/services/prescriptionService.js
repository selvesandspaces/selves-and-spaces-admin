import { createClient } from '@/lib/supabase/server';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api/client';

// Prescriptions sit under a consultation and are for the admin and consultants only; the API answers 403 to
// everyone else. Rows are returned as the API sends them (snake_case):
//   prescription { id, consultation_id, contact_id, prescribed_by, notes, created_at, updated_at,
//     items[{ id, position, medicine_name, dosage, frequency ("1-0-0-1"), duration_days, food_timing, instructions }] }
export function listPrescriptions(consultationId) {
  return apiGet(`/consultations/${encodeURIComponent(consultationId)}/prescriptions`);
}

export function createPrescription(consultationId, data) {
  return apiPost(`/consultations/${encodeURIComponent(consultationId)}/prescriptions`, data);
}

// Send `items` to replace the whole medicine list; `notes` alone leaves it as it is.
export function updatePrescription(id, data) {
  return apiPatch(`/prescriptions/${encodeURIComponent(id)}`, data);
}

export function deletePrescription(id) {
  return apiDelete(`/prescriptions/${encodeURIComponent(id)}`);
}

// Server-side only: the PDF needs the bearer token. Returns { status, buffer, filename }.
export async function fetchPrescriptionPdf(id) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { status: 401 };
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/prescriptions/${encodeURIComponent(id)}/pdf`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) return { status: res.status };
  const disposition = res.headers.get('content-disposition') ?? '';
  const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? 'prescription.pdf';
  return { status: 200, buffer: await res.arrayBuffer(), filename };
}

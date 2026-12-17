import { cache } from 'react';
import { isNotFound } from '@/lib/api/errors';
import { apiGet, apiGetAll, apiPatch } from '@/lib/api/client';

// API (StaffOut): { id, email, name, role, deactivated, preferred_name, personal_phone, work_phone,
//   emergency_contact_name/_phone/_relationship, specialty, qualification, license_number,
//   years_of_experience, languages[], supervisor_id, notes, updated_at, metrics{active_clients,
//   referrals_received} }
export function staffFromApi(s) {
  return {
    id: s.id,
    email: s.email ?? '',
    name: s.name || s.preferred_name || s.email || 'Staff member',
    role: s.role,
    deactivated: !!s.deactivated,
    preferredName: s.preferred_name ?? '',
    personalPhone: s.personal_phone ?? '',
    workPhone: s.work_phone ?? '',
    emergencyName: s.emergency_contact_name ?? '',
    emergencyPhone: s.emergency_contact_phone ?? '',
    emergencyRelationship: s.emergency_contact_relationship ?? '',
    specialty: s.specialty ?? '',
    qualification: s.qualification ?? '',
    licenseNumber: s.license_number ?? '',
    yearsOfExperience: s.years_of_experience ?? '',
    languages: s.languages ?? [],
    supervisorId: s.supervisor_id ?? '',
    notes: s.notes ?? '',
    activeClients: s.metrics?.active_clients ?? 0,
    referralsReceived: s.metrics?.referrals_received ?? 0,
  };
}

// Admin only (GET /staff).
export const getStaffList = cache(async (role) => {
  const raw = await apiGetAll(role ? `/staff?role=${role}` : '/staff');
  return raw.map(staffFromApi);
});

// Active consultants and the admin: who an assessment can be billed under. Admin and coordinators (GET /staff/billers).
export const getBillers = cache(async () => (await apiGet('/staff/billers')).map((b) => ({ id: b.id, name: b.name || 'Consultant' })));

export async function getStaff(id) {
  try {
    return staffFromApi(await apiGet(`/staff/${id}`));
  } catch (err) {
    if (isNotFound(err)) return null;
    throw err;
  }
}

// GET/PATCH /staff/me work for any staff role; the profile fields only (no supervisor or notes).
export async function getMyStaffProfile() {
  return staffFromApi(await apiGet('/staff/me'));
}

export async function updateMyStaffProfile(changes) {
  return staffFromApi(await apiPatch('/staff/me', changes));
}

// Admin: also supervisor_id and notes.
export async function updateStaff(id, changes) {
  return staffFromApi(await apiPatch(`/staff/${id}`, changes));
}

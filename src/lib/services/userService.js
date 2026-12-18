import { apiGet, apiPatch, apiPost } from '@/lib/api/client';
import { STAFF_ROLES } from '@/lib/access';

// API (UserOut): { id, email, roles[], created_at, last_sign_in_at, deactivated, status, name, phone,
//   address{line1,line2,city,state,postal_code,country} }
function fromApi(u) {
  const a = u.address;
  return {
    id: u.id,
    email: u.email ?? '',
    roles: u.roles ?? [],
    createdAt: u.created_at,
    lastSignInAt: u.last_sign_in_at,
    deactivated: !!u.deactivated,
    // One display status from the API: 'invited' | 'active' | 'deactivated' (deactivated beats invited).
    // The fallback covers a backend that predates the field.
    status: u.status ?? (u.deactivated ? 'deactivated' : 'active'),
    name: u.name ?? '',
    phone: u.phone ?? '',
    address: a
      ? {
          line1: a.line1 ?? '',
          line2: a.line2 ?? '',
          city: a.city ?? '',
          state: a.state ?? '',
          postalCode: a.postal_code ?? '',
          country: a.country ?? '',
        }
      : null,
  };
}

// id -> 'invited' | 'active' | 'deactivated' for everyone with a staff role. StaffOut has no status,
// so it comes from the users endpoint (page-based, 100 per page), one role at a time.
export async function getStaffStatuses() {
  const statuses = {};
  await Promise.all(STAFF_ROLES.map(async (role) => { // the roles are independent, so ask for them together
    for (let page = 1; ; page += 1) {
      const users = (await apiGet(`/users?page=${page}&per_page=100&role=${role}`)).map(fromApi);
      users.forEach((u) => { statuses[u.id] = u.status; });
      if (users.length < 100) break;
    }
  }));
  return statuses;
}

export async function setUserActive(id, active) {
  return fromApi(await apiPost(`/users/${id}/${active ? 'activate' : 'deactivate'}`));
}

// PATCH /users/me. The API ignores null fields (so a saved value can't be cleared) and replaces
// `address` as a whole, so callers send only the fields they want to set.
export async function updateProfile(changes) {
  return fromApi(await apiPatch('/users/me', changes));
}

// POST /users/invite: sends Supabase's invite email and grants the staff role. 409 if the email exists.
export async function inviteUser({ email, role, name, phone }) {
  return fromApi(
    await apiPost('/users/invite', { email, role, ...(name ? { name } : {}), ...(phone ? { phone } : {}) })
  );
}

// PATCH /users/{id}/role: staff roles only; the API refuses to touch the admin or customers.
export async function changeUserRole(id, role) {
  return fromApi(await apiPatch(`/users/${id}/role`, { role }));
}

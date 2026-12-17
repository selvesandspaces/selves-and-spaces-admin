import { cache } from 'react';
import { apiGet, apiGetAll, apiPatch, apiPost, apiDelete } from '@/lib/api/client';

// API (ServiceOut): { id, name, category, description, default_price, tax_rate, duration_minutes,
//   status, created_at, updated_at }. Money and rates arrive as decimal strings and stay strings.
function fromApi(s) {
  return {
    id: s.id,
    name: s.name,
    category: s.category,
    description: s.description ?? '',
    price: String(s.default_price),
    taxRate: String(s.tax_rate),
    durationMinutes: s.duration_minutes ?? null,
    bufferMinutes: s.buffer_minutes ?? 15, // free time kept before and after a booking of this service
    unitsIncluded: s.units_included ?? 1,
    status: s.status,
  };
}

// Only admins get inactive services back (the API ignores include_inactive for other roles).
export const getServices = cache(async ({ includeInactive = false, category } = {}) => {
  const qs = new URLSearchParams();
  if (includeInactive) qs.set('include_inactive', 'true');
  if (category) qs.set('category', category);
  const q = qs.toString();
  return (await apiGetAll(`/services${q ? `?${q}` : ''}`)).map(fromApi);
});

export async function createService(data) {
  return fromApi(await apiPost('/services', data));
}

export async function updateService(id, data) {
  return fromApi(await apiPatch(`/services/${id}`, data));
}

// DELETE only deactivates; invoices that used the service keep their history.
export async function deactivateService(id) {
  await apiDelete(`/services/${id}`);
}

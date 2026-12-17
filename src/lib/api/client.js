import { createClient } from '@/lib/supabase/server';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

// Thrown for every failed API call. `status` is the HTTP status (0 = could not reach the server,
// 504 = timed out). Existing callers that only read `message` keep working.
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// FastAPI validation errors arrive as { detail: [{ loc, msg }] }; other errors as { detail: "..." }.
function describeError(status, text) {
  try {
    const { detail } = JSON.parse(text);
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) {
      return detail
        .map((d) => `${(d.loc ?? []).filter((l) => l !== 'body').join('.')}: ${d.msg}`)
        .join('; ');
    }
  } catch {}
  return text || `Request failed (${status})`;
}

async function authHeaders() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(method, path, { body, formData } = {}) {
  const headers = await authHeaders();
  const options = { method, headers, cache: 'no-store', signal: AbortSignal.timeout(20000) };

  if (formData) {
    options.body = formData; // fetch sets the multipart boundary itself
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, options);
  } catch (err) {
    const timedOut = err?.name === 'TimeoutError';
    throw new ApiError(
      timedOut
        ? 'The server took too long to respond. Please try again.'
        : 'Could not reach the server. Make sure the API is running.',
      timedOut ? 504 : 0
    );
  }

  if (res.status === 204) return null;

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const message = describeError(res.status, text);
    // A bare "Internal Server Error" says nothing; name the endpoint so the backend log can be matched.
    throw new ApiError(
      res.status >= 500 ? `${message} (${method} ${path.split('?')[0]} returned ${res.status})` : message,
      res.status
    );
  }

  return res.json();
}

export const apiGet = (path) => request('GET', path);
export const apiPost = (path, body) => request('POST', path, { body });
export const apiPatch = (path, body) => request('PATCH', path, { body });
export const apiDelete = (path) => request('DELETE', path);
export const apiUpload = (path, formData) => request('POST', path, { formData });

// Fetches every page of a list endpoint. The first page goes alone: most lists are short, and firing four
// parallel requests for every list multiplies the load on the API (and on its auth lookups). Only when the
// first page is full do the rest come in parallel batches; a short page ends the list.
const PAGE_SIZE = 100; // the API's maximum
const BATCH = 4;

export async function apiGetAll(path) {
  const sep = path.includes('?') ? '&' : '?';
  const page = (n) => apiGet(`${path}${sep}limit=${PAGE_SIZE}&offset=${n * PAGE_SIZE}`);
  const all = await page(0);
  if (all.length < PAGE_SIZE) return all;
  for (let start = 1; ; start += BATCH) {
    const pages = await Promise.all(Array.from({ length: BATCH }, (_, i) => page(start + i)));
    for (const p of pages) all.push(...p);
    if (pages.some((p) => p.length < PAGE_SIZE)) return all;
  }
}

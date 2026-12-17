// Turns API errors into text for the UI. Plain module: safe on the server and in client components.
// `err.status` comes from ApiError (lib/api/client.js); 0 means the server was unreachable.

// The one way to ask "was this a 404?": by status, never by message wording.
export const isNotFound = (err) => err?.status === 404;

export function friendlyError(err) {
  const status = err?.status;
  if (status === 403) return "You don't have access to this.";
  if (status === 404) return 'Not found.';
  // 409 (conflict: callers should refetch) and 422 (validation) carry useful API text.
  if (status === 409 || status === 422) return err.message || 'Something went wrong.';
  if (status === 0 || status === 502 || status === 503 || status === 504) {
    return 'The service is having trouble right now. Please try again.';
  }
  return err?.message || 'Something went wrong.';
}

// Parses describeError's "field: msg; field2: msg" text into { field: msg }. Nested locs keep their
// dotted path ("address.city"). Parts without a "field:" prefix are ignored.
export function fieldErrors(message) {
  const out = {};
  if (typeof message !== 'string') return out;
  for (const part of message.split('; ')) {
    const m = /^([\w.[\]-]+): (.+)$/.exec(part.trim());
    if (m && !(m[1] in out)) out[m[1]] = m[2];
  }
  return out;
}

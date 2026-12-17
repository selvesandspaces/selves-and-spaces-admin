// Build an API payload from a form: only values that changed and are non-empty are sent.
// The API ignores nulls on update, so a saved value can be changed but not cleared; empty fields are
// simply left out. `base` is the saved record (edit) or null (create).
export function buildChanges(map, form, base, skip = []) {
  const out = {};
  for (const [field, apiField] of Object.entries(map)) {
    if (skip.includes(field)) continue;
    const isBool = typeof form[field] === 'boolean';
    const current = isBool ? form[field] : String(form[field] ?? '').trim();
    const previous = base
      ? isBool ? !!base[field] : String(base[field] ?? '').trim()
      : isBool ? false : '';
    if (current !== previous && current !== '') out[apiField] = current;
  }
  return out;
}

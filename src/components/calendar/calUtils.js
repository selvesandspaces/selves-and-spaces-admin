import { addDays, startOfWeek, istDateKey } from '@/lib/utils';

export const TYPE_LABELS = { consultation: 'Consultation', assessment: 'Assessment', therapy: 'Session' };
export const TYPE_STYLES = {
  consultation: 'bg-info-soft/80 border-info/50 text-info-ink',
  assessment: 'bg-lilac-soft border-lilac text-plum-muted',
  therapy: 'bg-brand/30 border-brand/60 text-plum',
};
export const INACTIVE = ['cancelled', 'no_show'];
// Appointments that can still be rescheduled or have their status changed.
export const OPEN_STATUSES = ['scheduled', 'confirmed'];
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// A real calendar date (rejects 2026-02-31) from 1900 on.
export function isDateKey(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  if (y < 1900) return false;
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

// Minutes since midnight of an instant, as seen in IST.
export function istMinutes(iso) {
  const d = new Date(Date.parse(iso) + 330 * 60000);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

export const hhmm = (iso) => {
  const m = istMinutes(iso);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

export function monthGridStart(dateKey) {
  return startOfWeek(`${dateKey.slice(0, 7)}-01`);
}

// The 'YYYY-MM-DD' keys shown by a view (the month grid is always 6 weeks).
export function viewDays(view, dateKey) {
  if (view === 'day') return [dateKey];
  const first = view === 'week' ? startOfWeek(dateKey) : monthGridStart(dateKey);
  return Array.from({ length: view === 'week' ? 7 : 42 }, (_, i) => addDays(first, i));
}

export function shiftDate(view, dateKey, dir) {
  if (view === 'day') return addDays(dateKey, dir);
  if (view === 'week') return addDays(dateKey, dir * 7);
  const [y, m] = dateKey.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + dir, 1));
  return d.toISOString().slice(0, 10);
}

const fmt = (key, opts) => new Date(`${key}T00:00:00Z`).toLocaleDateString('en-IN', { timeZone: 'UTC', ...opts });
export const dayLabel = (key) => fmt(key, { weekday: 'short', day: 'numeric', month: 'short' });
export const longDayLabel = (key) => fmt(key, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const monthLabel = (key) => fmt(key, { month: 'long', year: 'numeric' });
export const weekdayShort = (key) => fmt(key, { weekday: 'short' });

export function rangeLabel(view, dateKey) {
  if (view === 'day') return longDayLabel(dateKey);
  if (view === 'month') return monthLabel(dateKey);
  const start = startOfWeek(dateKey);
  return `${dayLabel(start)} – ${dayLabel(addDays(start, 6))}`;
}

export function groupByDay(appointments) {
  const map = {};
  for (const a of appointments) (map[istDateKey(a.startAt)] ??= []).push(a);
  for (const list of Object.values(map)) list.sort((x, y) => Date.parse(x.startAt) - Date.parse(y.startAt));
  return map;
}

// Blocked time per day (IST): a block spanning days is clipped to each day as minutes from midnight.
// Returns { 'YYYY-MM-DD': [{ ...block, start, end }] } for the given day keys.
export function blocksByDay(blocks, days) {
  const map = {};
  for (const b of blocks) {
    const sd = istDateKey(b.startAt);
    const ed = istDateKey(b.endAt);
    for (const d of days) {
      if (d < sd || d > ed) continue;
      const start = d === sd ? istMinutes(b.startAt) : 0;
      const end = d === ed ? istMinutes(b.endAt) : 24 * 60;
      if (end <= start) continue;
      (map[d] ??= []).push({ ...b, start, end });
    }
  }
  for (const list of Object.values(map)) list.sort((x, y) => x.start - y.start);
  return map;
}

export const blockLabel = (b) => `${b.mine ? 'You' : b.ownerName}${b.reason ? `: ${b.reason}` : ''}`;

// Side-by-side columns for overlapping appointments in one day: adds `col` and `cols`.
export function layoutDay(list) {
  const out = [];
  let group = [];
  let groupEnd = -1;
  const flush = () => {
    const cols = Math.max(1, ...group.map((g) => g.col + 1));
    group.forEach((g) => out.push({ ...g, cols }));
    group = [];
  };
  for (const a of list) {
    const start = istMinutes(a.startAt);
    const end = Math.max(istMinutes(a.endAt), start + 15);
    if (group.length && start >= groupEnd) {
      flush();
      groupEnd = -1;
    }
    const used = new Set(group.filter((g) => g.end > start).map((g) => g.col));
    let col = 0;
    while (used.has(col)) col += 1;
    group.push({ ...a, start, end, col });
    groupEnd = Math.max(groupEnd, end);
  }
  if (group.length) flush();
  return out;
}

export const STATUS_TEXT = { cancelled: 'cancelled', no_show: 'no show' };
export const statusText = (status) => STATUS_TEXT[status] ?? String(status ?? '').replace(/_/g, ' ');

// Full accessible name for an appointment link: type, client, therapist (if known), day, time range, status.
export function appointmentLabel(a, therapistName) {
  return [
    TYPE_LABELS[a.type] ?? a.type,
    a.contactName,
    therapistName,
    dayLabel(istDateKey(a.startAt)),
    `${hhmm(a.startAt)} to ${hhmm(a.endAt)}`,
    statusText(a.status),
  ]
    .filter(Boolean)
    .join(', ');
}

// Appointment page link; `from` (the calendar path + query the user came from) lets Back return to it.
export const appointmentHref = (id, from) =>
  `/calendar/appointments/${encodeURIComponent(id)}${from ? `?from=${encodeURIComponent(from)}` : ''}`;

import { requireArea } from '@/lib/guard';
import { can } from '@/lib/access';
import { getAllBlocks, getCalendar, getTherapists } from '@/lib/services/scheduleService';
import { getClients } from '@/lib/services/clientService';
import { getServices } from '@/lib/services/billingService';
import CalendarView from '@/components/calendar/CalendarView';
import { isDateKey, viewDays } from '@/components/calendar/calUtils';
import { addDays, todayIst, toIsoWithOffset } from '@/lib/utils';

const VIEWS = ['day', 'week', 'month'];
const STATUSES = ['scheduled', 'confirmed', 'completed', 'cancelled', 'rescheduled', 'no_show'];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const first = (v) => (Array.isArray(v) ? v[0] : v);

export default async function CalendarPage({ searchParams }) {
  const session = await requireArea('calendar');
  const sp = await searchParams;
  const view = VIEWS.includes(first(sp.view)) ? first(sp.view) : 'week';
  const date = isDateKey(first(sp.date)) ? first(sp.date) : todayIst();
  const status = STATUSES.includes(first(sp.status)) ? first(sp.status) : '';
  const isOps = can(session.roles, 'assignments');
  // Admins and managers can switch to "My calendar": only what is assigned to them. Therapists always see just their own.
  const mine = isOps && first(sp.scope) === 'mine';
  const therapist = mine ? session.id : isOps ? (UUID_RE.test(first(sp.therapist) ?? '') ? first(sp.therapist) : '') : '';

  const days = viewDays(view, date);
  const rangeStart = toIsoWithOffset(days[0], '00:00');
  const rangeEnd = toIsoWithOffset(addDays(days[days.length - 1], 1), '00:00');
  const [appointments, therapists, clients, services, allBlocks] = await Promise.all([
    getCalendar({
      start: toIsoWithOffset(days[0], '00:00'),
      end: toIsoWithOffset(addDays(days[days.length - 1], 1), '00:00'),
      therapistId: therapist || undefined,
      status: status || undefined,
    }),
    isOps ? getTherapists('therapy') : null,
    getClients(),
    getServices().catch(() => []),
    getAllBlocks(rangeStart, rangeEnd).catch(() => []),
  ]);
  // Blocked time is everyone's, shown to everyone; the therapist filter narrows it to that person.
  const blocks = therapist ? allBlocks.filter((b) => b.therapistId === therapist) : allBlocks;

  return (
    <CalendarView
      view={view}
      date={date}
      therapist={mine ? '' : therapist}
      scope={mine ? 'mine' : 'all'}
      userId={session.id}
      status={status}
      appointments={appointments}
      blocks={blocks}
      therapists={therapists?.map((t) => ({ id: t.id, name: t.name, role: t.role })) ?? null}
      clients={clients.filter((c) => c.status === 'active').map((c) => ({ id: c.id, name: c.name }))}
      services={services.map((s) => ({ id: s.id, name: s.name, category: s.category, durationMinutes: s.durationMinutes }))}
    />
  );
}

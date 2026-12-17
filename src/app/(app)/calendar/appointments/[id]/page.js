import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AlertTriangle } from 'lucide-react';
import { requireArea } from '@/lib/guard';
import { can } from '@/lib/access';
import { friendlyError } from '@/lib/api/errors';
import { getAppointment, getTherapists } from '@/lib/services/scheduleService';
import AppointmentDetail from '@/components/calendar/AppointmentDetail';

const first = (v) => (Array.isArray(v) ? v[0] : v);

// Only same-app calendar paths are accepted as a way back.
function safeFrom(v) {
  const s = first(v);
  if (typeof s !== 'string' || s.length > 500) return '/calendar';
  if (s !== '/calendar' && !s.startsWith('/calendar?') && !s.startsWith('/calendar/')) return '/calendar';
  if (s.startsWith('//') || /[\\\r\n]/.test(s)) return '/calendar';
  return s;
}

export default async function AppointmentPage({ params, searchParams }) {
  const session = await requireArea('calendar');
  const { id } = await params;
  const sp = await searchParams;
  const from = safeFrom(sp?.from);
  const isOps = can(session.roles, 'assignments');

  let appointment;
  try {
    appointment = await getAppointment(id);
  } catch (err) {
    if (err?.status === 404) notFound();
    const retry = `/calendar/appointments/${encodeURIComponent(id)}${from !== '/calendar' ? `?from=${encodeURIComponent(from)}` : ''}`;
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8 text-center">
        <AlertTriangle className="w-10 h-10 text-plum-muted" aria-hidden="true" />
        <p role="alert" className="text-sm text-plum-muted max-w-sm">{friendlyError(err)}</p>
        <div className="flex gap-3 text-sm font-medium text-plum">
          <Link href={retry} className="hover:underline">Try again</Link>
          <Link href={from} className="hover:underline">Back to calendar</Link>
        </div>
      </div>
    );
  }
  if (!appointment) notFound(); // therapists get 404 for other therapists' appointments

  let therapists = null;
  if (isOps) {
    try {
      therapists = (await getTherapists()).map((t) => ({ id: t.id, name: t.name }));
    } catch {
      therapists = [];
    }
  }
  const therapistName = isOps ? therapists.find((t) => t.id === appointment.therapistId)?.name || 'Therapist' : 'You';

  return (
    <AppointmentDetail
      appointment={appointment}
      isOps={isOps}
      canClinical={can(session.roles, 'clinical')}
      therapistName={therapistName}
      from={from}
    />
  );
}

import { UserPlus, Hourglass, BadgeCheck, UserCheck, UserMinus, FolderKanban, Gavel, ArrowRightCircle, CalendarCheck, Receipt } from 'lucide-react';
import KpiLink from './KpiLink';
import Panel from './Panel';
import AppointmentRows from './AppointmentRows';
import TasksSection from './TasksSection';
import { formatDateTime, formatCurrency } from '@/lib/utils';

export default function ManagerDashboard({ data, tasks = [] }) {
  if (!data) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-4 text-sm text-red-700">
        Couldn&apos;t load the dashboard. Refresh the page to try again.
      </div>
    );
  }
  const b = data.bookingsByType ?? {};
  const bookingSplit = `${b.consultation ?? 0} consultation · ${b.assessment ?? 0} assessment · ${b.therapy ?? 0} therapy`;
  // Clinic-wide, with no clinical content: leads, cases, bookings and money.
  const cards = [
    { href: '/leads', title: 'New leads', value: data.newLeads.toString(), icon: UserPlus, accentColor: 'text-plum' },
    { href: '/leads', title: 'Awaiting qualification', value: data.awaitingQualification.toString(), icon: Hourglass, accentColor: 'text-plum-muted' },
    { href: '/leads', title: 'Qualified', value: data.qualifiedLeads.toString(), icon: BadgeCheck, accentColor: 'text-brand' },
    { href: '/leads', title: 'Converted', value: data.convertedContacts.toString(), delta: { label: `${data.convertedLast30Days} in the last 30 days`, positive: true }, icon: UserCheck, accentColor: 'text-info' },
    { href: '/clients', title: 'Needs a therapist', value: data.unassignedClients.toString(), delta: { label: 'active, unassigned', positive: data.unassignedClients === 0 }, icon: UserMinus, accentColor: 'text-plum-muted' },
    { href: '/cases', title: 'Open cases', value: data.openCases.toString(), icon: FolderKanban, accentColor: 'text-plum' },
    { href: '/cases', title: 'Awaiting confirmation', value: data.awaitingConfirmation.toString(), delta: { label: 'recommended step to confirm', positive: data.awaitingConfirmation === 0 }, icon: Gavel, accentColor: 'text-plum-muted' },
    { href: '/cases', title: 'Next step needed', value: data.assessmentsAwaitingNextStep.toString(), delta: { label: 'assessment done', positive: data.assessmentsAwaitingNextStep === 0 }, icon: ArrowRightCircle, accentColor: 'text-info' },
    { href: '/calendar', title: 'Current bookings', value: data.currentBookings.toString(), delta: { label: bookingSplit, positive: true }, icon: CalendarCheck, accentColor: 'text-brand' },
    { href: '/invoices', title: 'Unpaid invoices', value: data.unpaidInvoices.toString(), delta: { label: `${formatCurrency(data.unpaidBalance)} outstanding`, positive: data.unpaidInvoices === 0 }, icon: Receipt, accentColor: 'text-plum' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">
        {cards.map((c) => <KpiLink key={c.title} {...c} />)}
      </div>
      <TasksSection tasks={tasks} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AppointmentRows title="Today's appointments" items={data.todaysAppointments} empty="Nothing scheduled today." href="/calendar" />
        <AppointmentRows title="Upcoming consultations" items={data.upcomingConsultations} empty="No consultations coming up." showDate href="/calendar" />
      </div>
      <Panel title="Therapist availability" empty="No active therapists.">
        {data.therapistAvailability.map((t) => (
          <div key={t.therapistId} className="flex items-center justify-between gap-3 px-5 py-3 border-b border-lilac/10 last:border-0">
            <p className="text-sm text-ink truncate">{t.name}</p>
            <p className="text-xs text-plum-muted text-right shrink-0">
              {t.nextFreeSlot ? `Next free: ${formatDateTime(t.nextFreeSlot)}` : 'No free slot in 14 days'}
            </p>
          </div>
        ))}
      </Panel>
    </div>
  );
}

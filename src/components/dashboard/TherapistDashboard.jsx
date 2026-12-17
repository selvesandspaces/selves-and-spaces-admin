import { Users, NotebookPen, ClipboardList, Activity, CalendarCheck, Receipt, MessageSquareText, FileCheck } from 'lucide-react';
import KpiLink from './KpiLink';
import AppointmentRows from './AppointmentRows';
import TasksSection from './TasksSection';
import { formatCurrency } from '@/lib/utils';

// A clinician's own numbers. Consultants also see their consultations and the assessment invoices to collect;
// specialists and fellows do therapy only, so those cards (and the API fields) are absent for them.
export default function TherapistDashboard({ data, tasks = [], showConsultations = false }) {
  if (!data) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-4 text-sm text-red-700">
        Couldn&apos;t load the dashboard. Refresh the page to try again.
      </div>
    );
  }
  const cards = [
    { href: '/assessments', title: 'Current assessments', value: data.currentAssessments.toString(), delta: { label: `${data.completedAssessments} completed`, positive: true }, icon: ClipboardList, accentColor: 'text-plum' },
    { href: '/sessions', title: 'Current sessions', value: data.currentSessions.toString(), delta: { label: `${data.completedSessions} completed`, positive: true }, icon: Activity, accentColor: 'text-brand' },
    { href: '/calendar', title: 'Current bookings', value: data.currentBookings.toString(), delta: { label: 'from today on', positive: true }, icon: CalendarCheck, accentColor: 'text-info' },
    { href: '/clients', title: 'Assigned clients', value: data.assignedClients.toString(), icon: Users, accentColor: 'text-plum' },
    { href: '/sessions', title: 'Pending notes', value: data.pendingSessionNotes.toString(), delta: { label: 'completed sessions without a note', positive: data.pendingSessionNotes === 0 }, icon: NotebookPen, accentColor: 'text-plum-muted' },
    { href: '/invoices', title: 'Unpaid invoices', value: data.unpaidInvoices.toString(), delta: { label: `${formatCurrency(data.unpaidBalance)} outstanding`, positive: data.unpaidInvoices === 0 }, icon: Receipt, accentColor: 'text-plum' },
    ...(showConsultations && data.upcomingConsultations !== null
      ? [
          { href: '/consultations', title: 'Upcoming consultations', value: data.upcomingConsultations.toString(), icon: MessageSquareText, accentColor: 'text-plum-muted' },
          { href: '/invoices', title: 'Assessments to bill', value: (data.assessmentsToBill ?? 0).toString(), delta: { label: 'unpaid assessment invoices', positive: !data.assessmentsToBill }, icon: FileCheck, accentColor: 'text-info' },
        ]
      : []),
  ];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => <KpiLink key={c.title} {...c} />)}
      </div>
      <TasksSection tasks={tasks} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AppointmentRows title="Today's appointments" items={data.todaysAppointments} empty="Nothing scheduled today." href="/calendar" />
        <AppointmentRows title="Upcoming sessions" items={data.upcomingSessions} empty="No upcoming sessions." showDate />
      </div>
    </div>
  );
}

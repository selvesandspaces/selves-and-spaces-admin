import { Users, UserCheck, Stethoscope, UserCog, CalendarCheck, ClipboardCheck, Brain, FileText, Wallet, ShoppingBag, IndianRupee } from 'lucide-react';
import StatCard from './StatCard';
import TherapistReportTable from './TherapistReportTable';
import DateRangeForm from './DateRangeForm';
import TasksSection from './TasksSection';
import { formatCurrency, formatDate } from '@/lib/utils';

const ofTotal = (c) => `${c.completed} of ${c.total} completed`;

// The clinic side of the admin dashboard (/dashboard/admin). Service revenue (therapy payments)
// and e-commerce revenue are separate figures on purpose.
export default function CrmTab({ data, tasks = [] }) {
  if (!data) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-4 text-sm text-red-700">
        Couldn&apos;t load clinic data. Check the date range or refresh the page to try again.
      </div>
    );
  }

  const counts = [
    { title: 'Total clients', value: data.totalClients.toString(), delta: { label: `${data.activeClients} active`, positive: true }, icon: Users, accentColor: 'text-plum' },
    { title: 'Active clients', value: data.activeClients.toString(), icon: UserCheck, accentColor: 'text-brand' },
    { title: 'Active therapists', value: data.activeTherapists.toString(), icon: Stethoscope, accentColor: 'text-brand' },
    { title: 'Coordinators', value: data.operationalManagers.toString(), icon: UserCog, accentColor: 'text-plum-muted' },
  ];
  const activity = [
    { title: 'Consultations', value: data.consultations.total.toString(), delta: { label: ofTotal(data.consultations), positive: true }, icon: CalendarCheck, accentColor: 'text-plum' },
    { title: 'Assessments', value: data.assessments.total.toString(), delta: { label: ofTotal(data.assessments), positive: true }, icon: ClipboardCheck, accentColor: 'text-brand' },
    { title: 'Sessions', value: data.sessions.total.toString(), delta: { label: ofTotal(data.sessions), positive: true }, icon: Brain, accentColor: 'text-info' },
    { title: 'Invoices issued', value: data.invoicesIssued.toString(), icon: FileText, accentColor: 'text-plum' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {counts.map((c) => <StatCard key={c.title} {...c} />)}
      </div>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-ink">Tasks</h3>
        <TasksSection tasks={tasks} mine={false} />
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-ink">Activity in range</h3>
            <p className="text-xs text-plum-muted mt-0.5">{formatDate(data.dateFrom)} to {formatDate(data.dateTo)}</p>
          </div>
          <DateRangeForm action="/" from={data.dateFrom} to={data.dateTo} hidden={{ tab: 'crm' }} resetHref="/?tab=crm" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {activity.map((c) => <StatCard key={c.title} {...c} />)}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-ink">Money</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard title="Service revenue collected" value={formatCurrency(data.serviceRevenue)} delta={{ label: 'therapy payments in range', positive: true }} icon={IndianRupee} accentColor="text-plum" />
          <StatCard title="E-commerce revenue" value={formatCurrency(data.ecommerceRevenue)} delta={{ label: `${data.ecommerceOrders} paid orders in range`, positive: true }} icon={ShoppingBag} accentColor="text-info" />
          <StatCard title="Outstanding invoices" value={formatCurrency(data.outstandingBalance)} delta={{ label: 'as of now, all dates', positive: Number(data.outstandingBalance) === 0 }} icon={Wallet} accentColor="text-plum-muted" />
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-ink">Therapists</h3>
        <TherapistReportTable rows={data.therapists} />
      </section>
    </div>
  );
}

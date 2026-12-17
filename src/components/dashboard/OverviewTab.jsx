'use client';

import { motion } from 'framer-motion';
import { IndianRupee, Wallet, Receipt, Users, UserPlus, Percent, ListTodo, ShoppingBag, ClipboardList, Activity, CalendarCheck } from 'lucide-react';
import StatCard from './StatCard';
import KpiLink from './KpiLink';
import DateRangeForm from './DateRangeForm';
import { RevenueTrendChart, StatusBarChart } from './lazyCharts';
import { formatCurrency, formatDate } from '@/lib/utils';

const STATUS_LABELS = { draft: 'Draft', issued: 'Issued', partially_paid: 'Part paid', paid: 'Paid', cancelled: 'Cancelled', refunded: 'Refunded' };

const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' } } };

function Grid({ cards }) {
  return (
    <motion.div variants={stagger} initial="hidden" animate="visible" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map((c) => <motion.div key={c.title} variants={item}><StatCard {...c} /></motion.div>)}
    </motion.div>
  );
}

// The admin's business KPIs. Money and leads follow the date range; the "total" counts are lifetime.
export default function OverviewTab({ data }) {
  if (!data) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-4 text-sm text-red-700">
        Couldn&apos;t load the dashboard numbers. Check the date range or refresh the page to try again.
      </div>
    );
  }
  const overdue = data.overdueInvoiceCount;
  const money = [
    { title: 'Invoiced revenue', value: formatCurrency(data.invoicedAmount), delta: { label: `${data.invoicesIssued} invoices in range`, positive: true }, icon: Receipt, accentColor: 'text-plum' },
    { title: 'Collected', value: formatCurrency(data.serviceRevenue), delta: { label: 'invoice payments in range', positive: true }, icon: IndianRupee, accentColor: 'text-brand' },
    { title: 'Outstanding', value: formatCurrency(data.outstandingBalance), delta: { label: overdue ? `${formatCurrency(data.overdueInvoiceAmount)} overdue (${overdue})` : 'nothing overdue', positive: overdue === 0 }, icon: Wallet, accentColor: 'text-plum-muted' },
    { title: 'Shop revenue', value: formatCurrency(data.ecommerceRevenue), delta: { label: `${data.ecommerceOrders} paid orders in range`, positive: true }, icon: ShoppingBag, accentColor: 'text-info' },
  ];
  const people = [
    { title: 'Total clients', value: data.totalClients.toString(), delta: { label: `${data.activeClients} active`, positive: true }, icon: Users, accentColor: 'text-plum' },
    { title: 'Total leads', value: data.totalLeads.toString(), delta: { label: `${data.newLeads} new in range`, positive: true }, icon: UserPlus, accentColor: 'text-brand' },
    { title: 'Lead conversion', value: `${data.leadConversionRate}%`, delta: { label: `${data.convertedLeads} converted in range`, positive: true }, icon: Percent, accentColor: 'text-info' },
    { title: 'Open tasks', value: data.openTasks.toString(), delta: { label: data.overdueTasks ? `${data.overdueTasks} overdue` : 'none overdue', positive: data.overdueTasks === 0 }, icon: ListTodo, accentColor: 'text-plum-muted' },
  ];

  // Right now, clinic-wide (not tied to the date range).
  const current = [
    { href: '/assessments', title: 'Current assessments', value: data.currentAssessments.toString(), icon: ClipboardList, accentColor: 'text-plum' },
    { href: '/sessions', title: 'Current sessions', value: data.currentSessions.toString(), icon: Activity, accentColor: 'text-brand' },
    { href: '/calendar', title: 'Current bookings', value: data.currentBookings.toString(), delta: { label: 'from today on', positive: true }, icon: CalendarCheck, accentColor: 'text-info' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-ink">Right now</h3>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {current.map((c) => <KpiLink key={c.title} {...c} />)}
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-ink">Business at a glance</h3>
          <p className="text-xs text-plum-muted mt-0.5">{formatDate(data.dateFrom)} to {formatDate(data.dateTo)}</p>
        </div>
        <DateRangeForm action="/" from={data.dateFrom} to={data.dateTo} hidden={{ tab: 'overview' }} resetHref="/" />
      </div>

      <Grid cards={money} />
      <Grid cards={people} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2"><RevenueTrendChart data={data.revenueByMonth} /></div>
        <StatusBarChart title="Invoices by status" subtitle="All time" unit="invoices"
          data={data.invoicesByStatus.map((s) => ({ name: STATUS_LABELS[s.label] ?? s.label, value: s.count }))} />
      </div>
    </div>
  );
}

'use client';

import DataTable from '@/components/ui/DataTable';
import { formatCurrency } from '@/lib/utils';

// One view per admin report. Each gets the API's JSON for the range and renders summary figures plus tables
// that export to CSV. They are client components because the table columns are functions.

const titleCase = (s) => String(s).replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
const pct = (n) => `${n}%`;

function Summary({ items }) {
  return (
    <div className="bg-white rounded-xl border border-lilac/30 p-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      {items.map(([label, value]) => (
        <div key={label}>
          <p className="t-label">{label}</p>
          <p className="mt-1 text-sm font-semibold text-ink tabular-nums">{value}</p>
        </div>
      ))}
    </div>
  );
}

function Block({ title, children }) {
  return (
    <section className="space-y-2">
      <h4 className="text-sm font-semibold text-ink">{title}</h4>
      {children}
    </section>
  );
}

function Table({ rows, columns, name, empty = 'Nothing in this range.' }) {
  const data = rows.map((r, i) => ({ id: r.id ?? r.label ?? r.name ?? i, ...r }));
  return (
    <DataTable rows={data} columns={columns} selectable={false} exportName={name} emptyMessage={empty} noMatchMessage="No rows match."
      pageSize={50} />
  );
}

const col = (key, label, extra = {}) => ({ key, label, sortable: true, ...extra });
const num = (key, label) => col(key, label, { align: 'right' });
const money = (key, label) => col(key, label, { type: 'money', align: 'right' });
const labelled = (label = 'Label') => col('name', label, { sortable: true });

// A [{label, count}] list shown with a readable name.
const counted = (rows) => rows.map((r) => ({ name: titleCase(r.label), count: r.count }));

export function RevenueSummaryReport({ data }) {
  return (
    <div className="space-y-5">
      <Summary items={[['Invoiced (before tax)', formatCurrency(data.invoiced)], ['Collected', formatCurrency(data.collected)]]} />
      <Block title="Invoiced by service type (before tax)">
        <Table name="revenue-by-service-type" columns={[labelled('Service type'), money('amount', 'Amount')]}
          rows={data.by_category.map((r) => ({ name: titleCase(r.label), amount: r.amount }))} />
      </Block>
      <Block title="Collected by payment method">
        <Table name="collected-by-method" columns={[labelled('Method'), money('amount', 'Amount')]}
          rows={data.by_method.map((r) => ({ name: titleCase(r.label), amount: r.amount }))} />
      </Block>
      <Block title="Collected by month">
        <Table name="collected-by-month" columns={[labelled('Month'), money('amount', 'Amount')]}
          rows={data.by_month.map((r) => ({ name: r.label, amount: r.amount }))} />
      </Block>
    </div>
  );
}

export function InvoicesReport({ data }) {
  return (
    <div className="space-y-5">
      <Summary items={[['Invoices in range', data.total], ['Outstanding now', formatCurrency(data.outstanding)], ['Overdue invoices', data.overdue.length]]} />
      <Block title="By status (invoice date in range)">
        <Table name="invoices-by-status" columns={[labelled('Status'), num('count', 'Invoices'), money('amount', 'Total')]}
          rows={data.by_status.map((r) => ({ name: titleCase(r.label), count: r.count, amount: r.amount }))} />
      </Block>
      <Block title="Outstanding by age (as of today)">
        <Table name="invoice-ageing" columns={[labelled('Age'), num('count', 'Invoices'), money('amount', 'Balance')]}
          rows={data.ageing.map((r) => ({ name: r.label, count: r.count, amount: r.amount }))} />
      </Block>
      <Block title="Overdue invoices">
        <Table name="overdue-invoices" empty="Nothing is overdue."
          columns={[col('number', 'Invoice'), col('client', 'Client'), col('due_date', 'Due', { type: 'date' }), num('days_overdue', 'Days overdue'), money('balance_due', 'Balance')]}
          rows={data.overdue.map((r) => ({ id: r.invoice_id, ...r }))} />
      </Block>
    </div>
  );
}

export function LeadsReport({ data }) {
  return (
    <div className="space-y-5">
      <Summary items={[['Leads created', data.total], ['Converted', data.converted], ['Conversion rate', pct(data.conversion_rate)], ['Avg days to convert', data.avg_days_to_convert]]} />
      <Block title="Funnel">
        <Table name="lead-funnel" columns={[labelled('Status'), num('count', 'Leads')]} rows={counted(data.by_status)} />
      </Block>
      <Block title="By source">
        <Table name="leads-by-source" columns={[labelled('Source'), num('leads', 'Leads'), num('converted', 'Converted'), col('rate', 'Conversion', { align: 'right' })]}
          rows={data.by_source.map((r) => ({ name: r.label, leads: r.leads, converted: r.converted, rate: pct(r.conversion_rate) }))} />
      </Block>
    </div>
  );
}

export function ClientsReport({ data }) {
  return (
    <div className="space-y-5">
      <Summary items={[['Total clients', data.total], ['New in range', data.new_in_range], ['From leads', data.from_leads_in_range],
        ['Active, assigned', data.active_assigned], ['Active, needs a therapist', data.active_unassigned]]} />
      <Block title="By status">
        <Table name="clients-by-status" columns={[labelled('Status'), num('count', 'Clients')]} rows={counted(data.by_status)} />
      </Block>
      <Block title="New clients by month">
        <Table name="new-clients-by-month" columns={[labelled('Month'), num('count', 'Clients')]} rows={data.new_by_month.map((r) => ({ name: r.label, count: r.count }))} />
      </Block>
    </div>
  );
}

export function AppointmentsReport({ data }) {
  return (
    <div className="space-y-5">
      <Summary items={[['Appointments', data.total], ['No-show rate', pct(data.no_show_rate)], ['Cancellation rate', pct(data.cancellation_rate)]]} />
      <Block title="By status">
        <Table name="appointments-by-status" columns={[labelled('Status'), num('count', 'Appointments')]} rows={counted(data.by_status)} />
      </Block>
      <Block title="By type">
        <Table name="appointments-by-type" columns={[labelled('Type'), num('count', 'Appointments')]} rows={counted(data.by_type)} />
      </Block>
      <Block title="Per therapist">
        <Table name="appointments-by-therapist" columns={[labelled('Therapist'), num('total', 'Total'), num('completed', 'Completed'), num('no_show', 'No-shows'),
          col('nsr', 'No-show rate', { align: 'right' }), num('cancelled', 'Cancelled'), col('cr', 'Cancellation rate', { align: 'right' })]}
          rows={data.by_therapist.map((r) => ({ ...r, nsr: pct(r.no_show_rate), cr: pct(r.cancellation_rate) }))} />
      </Block>
    </div>
  );
}

export function CasesReport({ data }) {
  return (
    <div className="space-y-5">
      <Summary items={[['Cases opened', data.total], ['Still open', data.open]]} />
      <Block title="By stage">
        <Table name="cases-by-stage" columns={[labelled('Stage'), num('count', 'Cases')]} rows={counted(data.by_stage)} />
      </Block>
      <Block title="By pathway">
        <Table name="cases-by-pathway" columns={[labelled('Pathway'), num('count', 'Cases')]} rows={counted(data.by_pathway)} />
      </Block>
      <Block title="Step payments">
        <Table name="case-step-payments" columns={[labelled('Step'), num('paid', 'Paid'), num('waived', 'Waived'), num('unpaid', 'Unpaid')]}
          rows={data.payments.map((r) => ({ ...r, name: titleCase(r.label) }))} />
      </Block>
      <Block title="Why cases were closed">
        <Table name="cases-closed-reasons" columns={[labelled('Reason'), num('count', 'Cases')]} rows={data.closed_reasons.map((r) => ({ name: r.label, count: r.count }))} />
      </Block>
    </div>
  );
}

export function TasksReport({ data }) {
  return (
    <div className="space-y-5">
      <Summary items={[['Tasks created', data.total], ['Overdue now', data.overdue], ['Avg days to complete', data.avg_days_to_complete]]} />
      <Block title="By status">
        <Table name="tasks-by-status" columns={[labelled('Status'), num('count', 'Tasks')]} rows={counted(data.by_status)} />
      </Block>
      <Block title="Per person">
        <Table name="tasks-by-person" columns={[labelled('Assignee'), num('total', 'Total'), num('open', 'Open'), num('done', 'Done'), num('overdue', 'Overdue')]}
          rows={data.by_assignee.map((r) => ({ id: r.assignee_id, ...r }))} />
      </Block>
      <Block title="Overdue tasks">
        <Table name="overdue-tasks" empty="Nothing is overdue."
          columns={[col('title', 'Task'), col('assignee', 'Assigned to'), col('due_date', 'Due', { type: 'date' }), num('days_overdue', 'Days overdue')]}
          rows={data.overdue_tasks} />
      </Block>
    </div>
  );
}

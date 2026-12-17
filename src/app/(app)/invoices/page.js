import Link from 'next/link';
import { Plus } from 'lucide-react';
import { getInvoices } from '@/lib/services/invoiceService';
import { getClients } from '@/lib/services/clientService';
import { shortId } from '@/lib/utils';
import PageHeader from '@/components/ui/PageHeader';
import DataTable from '@/components/ui/DataTable';
import LoadError from '@/components/ui/LoadError';
import { buttonClasses } from '@/components/ui/buttonStyles';

const NEW_BUTTON = (
  <Link
    href="/invoices/new"
    className={buttonClasses({ size: 'md' })}
  >
    <Plus className="w-4 h-4" aria-hidden="true" /> New invoice
  </Link>
);

const COLUMNS = [
  { key: 'invoice', label: 'Invoice', type: 'person', sortable: true },
  { key: 'total', label: 'Total', type: 'money', sortable: true, align: 'right' },
  { key: 'balanceDue', label: 'Balance due', type: 'money', sortable: true, align: 'right', hideBelow: 'sm' },
  { key: 'invoiceDate', label: 'Date', type: 'date', sortable: true, hideBelow: 'md' },
  { key: 'displayStatus', label: 'Status', type: 'badge' },
  { key: 'emailBadge', label: 'Email', type: 'badge', hideBelow: 'lg' },
];

// `status` is a flat field built from display_status, so "Overdue" works with plain equality.
const VIEWS = {
  key: 'status',
  options: [
    { value: 'draft', label: 'Draft' },
    { value: 'issued', label: 'Issued' },
    { value: 'partially_paid', label: 'Partially paid' },
    { value: 'paid', label: 'Paid' },
    { value: 'overdue', label: 'Overdue' },
    { value: 'waived', label: 'Waived' },
    { value: 'cancelled', label: 'Cancelled' },
  ],
};
const DATE_FILTER = { key: 'invoiceDate', label: 'Invoice date' };

export default async function InvoicesPage() {
  let rows;
  try {
    const [invoices, clients] = await Promise.all([getInvoices(), getClients().catch(() => [])]);
    // Therapists only receive their own contacts, so unknown ids fall back to a short id.
    const clientNames = Object.fromEntries(clients.map((c) => [c.id, c.name]));
    rows = invoices.map((i) => ({
      id: i.id,
      // person-style cell: name = invoice number, email = client name (shown underneath)
      invoice: { name: i.number, email: clientNames[i.contactId] || `Client ${shortId(i.contactId)}` },
      total: i.total,
      balanceDue: i.displayStatus === 'draft' || i.displayStatus === 'cancelled' || i.displayStatus === 'waived' ? '' : i.balanceDue,
      invoiceDate: i.invoiceDate,
      displayStatus: i.displayStatus,
      status: i.displayStatus,
      emailBadge: i.emailStatus === 'sent' || i.emailStatus === 'failed' ? i.emailStatus : '',
    }));
  } catch (err) {
    return (
      <div className="p-4 sm:p-6">
        <PageHeader title="Invoices" actions={NEW_BUTTON} />
        <LoadError error={err} href="/invoices" what="invoices" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6">
      <PageHeader title="Invoices" count={rows.length} actions={NEW_BUTTON} />
      <DataTable
        rows={rows}
        columns={COLUMNS}
        getHref="/invoices/{id}"
        searchKeys={['invoice.name', 'invoice.email']}
        views={VIEWS}
        dateFilter={DATE_FILTER}
        defaultSort={{ key: 'invoiceDate', dir: 'desc' }}
        searchPlaceholder="Search invoices…"
        exportName="invoices"
        emptyMessage="No invoices yet."
        noMatchMessage="No invoices match your search or filters."
      />
    </div>
  );
}

import Link from 'next/link';
import DataTable from '@/components/ui/DataTable';
import { getSession } from '@/lib/session';
import { can } from '@/lib/access';
import { getInvoices } from '@/lib/services/invoiceService';
import { buttonClasses } from '@/components/ui/buttonStyles';

const statusLabel = (v) => v.charAt(0).toUpperCase() + v.slice(1).replace(/_/g, ' ');

const COLUMNS = [
  { key: 'number', label: 'Number', sortable: true },
  { key: 'date', label: 'Date', type: 'date', sortable: true, hideBelow: 'sm' },
  { key: 'total', label: 'Total', type: 'money', sortable: true, align: 'right' },
  { key: 'balance', label: 'Balance', type: 'money', sortable: true, align: 'right', hideBelow: 'sm' },
  { key: 'status', label: 'Status', type: 'badge', sortable: true },
];

// Compact invoice list for one client (used on the client page). Managers have no access to invoices.
export default async function ClientInvoices({ contactId }) {
  const session = await getSession();
  if (!session || !can(session.roles, 'invoices')) {
    return <p className="text-sm text-plum-muted italic">No access to invoices for your role.</p>;
  }

  let invoices = [];
  let failed = false;
  try {
    invoices = await getInvoices({ contactId });
  } catch {
    failed = true;
  }

  const rows = invoices.map((i) => ({
    id: i.id,
    number: i.number,
    date: i.invoiceDate,
    total: i.total,
    balance: i.balanceDue,
    status: i.displayStatus,
  }));
  const present = [...new Set(rows.map((r) => r.status))];

  if (failed) return <p className="text-sm text-red-700">Could not load invoices.</p>;
  return (
    <DataTable
      rows={rows}
      columns={COLUMNS}
      getHref="/invoices/{id}"
      searchKeys={['number']}
      views={{ key: 'status', options: present.map((v) => ({ value: v, label: statusLabel(v) })) }}
      dateFilter={{ key: 'date', label: 'Date' }}
      defaultSort={{ key: 'date', dir: 'desc' }}
      selectable={false}
      searchPlaceholder="Search invoices…"
      exportName="client-invoices"
      emptyMessage="No invoices for this client yet."
      noMatchMessage="No invoices match your search or filters."
      actions={
        <Link
          href={`/invoices/new?contact=${encodeURIComponent(contactId)}`}
          className={buttonClasses({ size: 'md' })}
        >
          New invoice
        </Link>
      }
    />
  );
}

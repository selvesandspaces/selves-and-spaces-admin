import Link from 'next/link';
import { Plus } from 'lucide-react';
import { getClients } from '@/lib/services/clientService';
import PageHeader from '@/components/ui/PageHeader';
import DataTable from '@/components/ui/DataTable';
import LoadError from '@/components/ui/LoadError';
import { buttonClasses } from '@/components/ui/buttonStyles';

const CASELOAD = { adult: 'Adult', adolescent: 'Adolescent', group: 'Group', individual: 'Individual' };
const COLUMNS = [
  { key: 'person', label: 'Client', type: 'person', sortable: true },
  { key: 'phone', label: 'Phone', hideBelow: 'md' },
  { key: 'caseload', label: 'Caseload', sortable: true, hideBelow: 'lg' },
  { key: 'status', label: 'Status', type: 'badge', sortable: true },
  { key: 'createdAt', label: 'Added', type: 'date', sortable: true, hideBelow: 'sm' },
];
const VIEWS = {
  key: 'status',
  options: [
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' },
    { value: 'on_hold', label: 'On hold' },
    { value: 'discharged', label: 'Discharged' },
  ],
};
const DATE_FILTER = { key: 'createdAt', label: 'Added' };

export default async function ClientsPage() {
  let clients;
  try {
    clients = await getClients();
  } catch (err) {
    return (
      <div className="p-4 sm:p-8">
        <PageHeader title="Clients" />
        <LoadError error={err} href="/clients" what="clients" />
      </div>
    );
  }
  const rows = clients.map((c) => ({
    id: c.id,
    person: { name: c.name, email: c.email },
    name: c.name,
    email: c.email,
    phone: c.phone,
    caseload: CASELOAD[c.caseloadType] ?? '',
    status: c.status,
    createdAt: c.createdAt,
  }));

  return (
    <div className="p-4 sm:p-8">
      <PageHeader
        title="Clients"
        count={rows.length}
        actions={
          <Link
            href="/clients/new"
            className={buttonClasses({ size: 'md' })}
          >
            <Plus className="w-4 h-4" aria-hidden="true" /> New client
          </Link>
        }
      />
      <DataTable
        rows={rows}
        columns={COLUMNS}
        getHref="/clients/{id}"
        searchKeys={['name', 'email', 'phone']}
        views={VIEWS}
        dateFilter={DATE_FILTER}
        defaultSort={{ key: 'createdAt', dir: 'desc' }}
        searchPlaceholder="Search clients…"
        exportName="clients"
        emptyMessage="No clients yet."
        noMatchMessage="No clients match your search or filters."
      />
    </div>
  );
}

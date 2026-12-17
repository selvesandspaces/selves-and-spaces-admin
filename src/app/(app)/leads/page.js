import Link from 'next/link';
import { Plus } from 'lucide-react';
import { getLeads } from '@/lib/services/leadService';
import { LEAD_SOURCE_LABELS, LEAD_STATUS_LABELS } from '@/lib/api/enums';
import PageHeader from '@/components/ui/PageHeader';
import DataTable from '@/components/ui/DataTable';
import LoadError from '@/components/ui/LoadError';
import { buttonClasses } from '@/components/ui/buttonStyles';

const COLUMNS = [
  { key: 'person', label: 'Lead', type: 'person', sortable: true },
  { key: 'phone', label: 'Phone', hideBelow: 'md' },
  { key: 'interest', label: 'Interest', hideBelow: 'lg' },
  { key: 'status', label: 'Status', type: 'badge', sortable: true },
  { key: 'createdAt', label: 'Created', type: 'date', sortable: true, hideBelow: 'sm' },
];
const VIEWS = {
  key: 'status',
  options: Object.entries(LEAD_STATUS_LABELS).filter(([value]) => value !== 'converted').map(([value, label]) => ({ value, label })),
};
const DATE_FILTER = { key: 'createdAt', label: 'Created' };

export default async function LeadsPage() {
  let leads;
  try {
    leads = await getLeads();
  } catch (err) {
    return (
      <div className="p-4 sm:p-8">
        <PageHeader title="Leads" />
        <LoadError error={err} href="/leads" what="leads" />
      </div>
    );
  }
  const rows = leads.map((l) => ({
    id: l.id,
    person: { name: l.name, email: l.email },
    name: l.name,
    email: l.email,
    phone: l.phone,
    source: LEAD_SOURCE_LABELS[l.source] ?? l.source,
    interest: l.serviceInterest || LEAD_SOURCE_LABELS[l.source] || l.source,
    status: l.status,
    createdAt: l.createdAt,
  }));

  return (
    <div className="p-4 sm:p-8">
      <PageHeader
        title="Leads"
        count={rows.length}
        actions={
          <Link
            href="/leads/new"
            className={buttonClasses({ size: 'md' })}
          >
            <Plus className="w-4 h-4" aria-hidden="true" /> New lead
          </Link>
        }
      />
      <DataTable
        rows={rows}
        columns={COLUMNS}
        getHref="/leads/{id}"
        searchKeys={['name', 'email', 'phone', 'source', 'interest']}
        views={VIEWS}
        dateFilter={DATE_FILTER}
        defaultSort={{ key: 'createdAt', dir: 'desc' }}
        searchPlaceholder="Search leads…"
        exportName="leads"
        emptyMessage="No leads yet."
        noMatchMessage="No leads match your search or filters."
      />
    </div>
  );
}

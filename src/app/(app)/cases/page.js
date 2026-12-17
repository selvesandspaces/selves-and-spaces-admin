import Link from 'next/link';
import { Inbox } from 'lucide-react';
import { getSession } from '@/lib/session';
import { can } from '@/lib/access';
import { getCases } from '@/lib/services/caseService';
import { getClients } from '@/lib/services/clientService';
import { CASE_STAGE_ORDER, CASE_STAGE_LABELS, RECOMMENDED_NEXT_LABELS, PAYMENT_STATUS_LABELS } from '@/lib/api/enums';
import { shortId } from '@/lib/utils';
import PageHeader from '@/components/ui/PageHeader';
import DataTable from '@/components/ui/DataTable';
import LoadError from '@/components/ui/LoadError';

const QUEUE = 'awaiting_confirmation';
const COLUMNS = [
  { key: 'person', label: 'Client', type: 'person', sortable: true },
  { key: 'pathway', label: 'Pathway', type: 'badge', sortable: true, hideBelow: 'sm' },
  { key: 'stage', label: 'Stage', type: 'badge', sortable: true },
  { key: 'payment', label: 'Payment', type: 'badge', sortable: true, hideBelow: 'sm' },
  { key: 'recommendation', label: 'Recommendation', type: 'chips', hideBelow: 'md', noExport: true },
  { key: 'updatedAt', label: 'Updated', type: 'date', sortable: true, hideBelow: 'sm' },
];
const VIEWS = { key: 'stage', options: CASE_STAGE_ORDER.map((s) => ({ value: s, label: CASE_STAGE_LABELS[s] })) };
const DATE_FILTER = { key: 'updatedAt', label: 'Updated' };
const FILTERS = [
  { key: 'payment', label: 'Payment', options: Object.entries(PAYMENT_STATUS_LABELS).map(([value, label]) => ({ value, label })) },
];

export default async function CasesPage() {
  const session = await getSession();
  const manage = can(session.roles, 'casesManage');

  let cases;
  try {
    cases = await getCases();
  } catch (err) {
    return (
      <div className="p-4 sm:p-8">
        <PageHeader title="Cases" />
        <LoadError error={err} href="/cases" what="cases" />
      </div>
    );
  }
  const clients = await getClients().catch(() => []);
  const names = new Map(clients.map((c) => [c.id, c]));

  // Rows carry no consultation id (clinical data) at all.
  const rows = cases.map((c) => {
    const client = names.get(c.contactId);
    const rec = [];
    if (c.recommendedNext) {
      if (c.recommendationStatus) rec.push({ label: c.recommendationStatus, status: c.recommendationStatus });
      rec.push(RECOMMENDED_NEXT_LABELS[c.recommendedNext] ?? c.recommendedNext);
    }
    return {
      id: c.id,
      person: { name: client?.name || `Client ${shortId(c.contactId)}`, email: client?.email || undefined },
      pathway: c.pathway,
      stage: c.stage,
      // The current step's payment; closed cases have nothing left to pay.
      payment: c.stage === 'closed' ? '' : c.paymentStatus,
      recommendation: rec,
      updatedAt: c.updatedAt || c.createdAt,
    };
  });
  const waiting = rows.filter((r) => r.stage === QUEUE).length;
  const unpaid = rows.filter((r) => r.payment === 'unpaid').length;

  return (
    <div className="p-4 sm:p-8">
      <PageHeader title="Cases" count={rows.length} />
      {manage && waiting > 0 && (
        <Link
          href="/cases?stage=awaiting_confirmation"
          className="mb-5 flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-medium border bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-200 transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <Inbox className="w-4 h-4" aria-hidden="true" />
            {waiting} {waiting === 1 ? 'case' : 'cases'} awaiting your confirmation
          </span>
          <span aria-hidden="true">Review →</span>
        </Link>
      )}
      {unpaid > 0 && (
        <Link
          href="/cases?payment=unpaid"
          className="mb-5 flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-medium border bg-lilac-soft/60 text-plum-muted border-lilac hover:bg-lilac-soft transition-colors"
        >
          <span>{unpaid} {unpaid === 1 ? 'case is' : 'cases are'} waiting for payment</span>
          <span aria-hidden="true">Show →</span>
        </Link>
      )}
      <DataTable
        rows={rows}
        columns={COLUMNS}
        getHref="/cases/{id}"
        searchKeys={['person']}
        filters={FILTERS}
        views={VIEWS}
        dateFilter={DATE_FILTER}
        defaultFilters={manage && waiting > 0 ? { stage: QUEUE } : undefined}
        defaultSort={{ key: 'updatedAt', dir: 'desc' }}
        searchPlaceholder="Search cases…"
        exportName="cases"
        emptyMessage="No cases yet."
        noMatchMessage="No cases match your search or filters."
      />
    </div>
  );
}

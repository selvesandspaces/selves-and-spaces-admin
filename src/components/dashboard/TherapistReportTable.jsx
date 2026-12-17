import DataTable from '@/components/ui/DataTable';
import { formatCurrency } from '@/lib/utils';

// Used by the CSV button too.
export const REPORT_COLUMNS = [
  { key: 'name', label: 'Therapist' },
  { key: 'clientsAssigned', label: 'Clients assigned' },
  { key: 'clientsAttended', label: 'Clients attended' },
  { key: 'sessionsScheduled', label: 'Sessions scheduled' },
  { key: 'sessionsCompleted', label: 'Sessions completed' },
  { key: 'consultationsCompleted', label: 'Consultations' },
  { key: 'assessmentsCompleted', label: 'Assessments' },
  { key: 'revenueGenerated', label: 'Revenue generated', money: true },
  { key: 'collectedRevenue', label: 'Collected', money: true },
  { key: 'pendingInvoiceAmount', label: 'Pending invoices', money: true },
];

const COLUMNS = REPORT_COLUMNS.map((c, i) => ({
  key: c.key,
  label: c.label,
  type: c.money ? 'money' : 'text',
  sortable: true,
  align: c.key === 'name' ? 'left' : 'right',
  hideBelow: i > 4 ? 'lg' : i > 2 ? 'md' : undefined,
}));

// Per-therapist columns of the API's TherapistReport as the standard list, with the totals as a strip above it.
export default function TherapistReportTable({ rows, totals }) {
  const data = rows.map((r) => ({ ...r, id: r.therapistId || r.name }));
  return (
    <div className="space-y-4">
      {totals && rows.length > 0 && (
        <div className="bg-white rounded-xl border border-lilac/30 p-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {REPORT_COLUMNS.filter((c) => c.key !== 'name').map((c) => (
            <div key={c.key}>
              <p className="t-label">{c.label}</p>
              <p className="mt-1 text-sm font-semibold text-ink tabular-nums">{c.money ? formatCurrency(totals[c.key]) : totals[c.key]}</p>
            </div>
          ))}
        </div>
      )}
      <DataTable
        rows={data}
        columns={COLUMNS}
        searchKeys={['name']}
        defaultSort={{ key: 'name', dir: 'asc' }}
        selectable={false}
        searchPlaceholder="Search therapists…"
        exportName="therapist-report"
        emptyMessage="No therapist activity in this range."
        noMatchMessage="No therapists match your search."
      />
    </div>
  );
}

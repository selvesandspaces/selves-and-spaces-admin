import Link from 'next/link';
import { Plus } from 'lucide-react';
import DataTable from '@/components/ui/DataTable';
import { RECOMMENDED_NEXT_LABELS } from '@/lib/api/enums';
import { RECORD_KINDS } from './recordKinds';
import { groupAssessments } from './assessmentGroups';
import { groupSessions } from './sessionGroups';
import { buttonClasses } from '@/components/ui/buttonStyles';

const STATUS_VIEW = {
  key: 'status',
  options: [
    { value: 'scheduled', label: 'Scheduled' },
    { value: 'in_progress', label: 'In progress' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'no_show', label: 'No show' },
  ],
};

const DATE_FILTER = { key: 'when', label: 'Date' };

const COLUMNS = {
  consultation: [
    { key: 'when', label: 'Date', type: 'datetime', sortable: true },
    { key: 'type', label: 'Type', sortable: true, hideBelow: 'sm' },
    { key: 'therapist', label: 'Therapist', sortable: true, hideBelow: 'md' },
    { key: 'status', label: 'Status', type: 'badge', sortable: true },
    { key: 'next', label: 'Recommended next', sortable: true, hideBelow: 'lg' },
    { key: 'recommendation', label: 'Recommendation', type: 'badge', hideBelow: 'lg' },
  ],
  assessment: [
    { key: 'when', label: 'Date', type: 'datetime', sortable: true },
    { key: 'phase', label: 'Current stage', sortable: true },
    { key: 'progress', label: 'Progress', hideBelow: 'md' },
    { key: 'type', label: 'Category', sortable: true, hideBelow: 'sm' },
    { key: 'therapist', label: 'Therapist', sortable: true, hideBelow: 'md' },
    { key: 'status', label: 'Status', type: 'badge', sortable: true },
  ],
  session: [
    { key: 'progress', label: 'Sessions', hideBelow: 'sm' },
    { key: 'when', label: 'Latest session', type: 'datetime', sortable: true },
    { key: 'next', label: 'Next session', type: 'date', hideBelow: 'md' },
    { key: 'therapist', label: 'Therapist', sortable: true, hideBelow: 'md' },
    { key: 'therapyType', label: 'Therapy type', type: 'badge', hideBelow: 'md' },
    { key: 'status', label: 'Status', type: 'badge', sortable: true },
  ],
};

// Server component: turns fetched records into plain rows for the DataTable. `nameOf(therapistId)` resolves names.
export default function RecordsTable({ kind, contactId, records, nameOf }) {
  const cfg = RECORD_KINDS[kind];
  const base = (r, when) => ({
    id: r.id,
    when,
    therapist: nameOf(r.therapist_id) ?? '',
    status: r.status,
    next: kind === 'consultation' && r.status === 'completed' ? RECOMMENDED_NEXT_LABELS[r.recommended_next] ?? '' : '',
    recommendation: kind === 'consultation' && r.status === 'completed' ? r.recommendation_status ?? 'pending' : '',
    therapyType: kind === 'session' ? r.therapy_type ?? 'direct' : '',
  });
  // Assessments: one row per assessment (all stages of a case), showing the furthest stage reached.
  const rows = kind === 'session'
    ? groupSessions(records).map((g) => ({
        ...base(g.latest, g.latest.start_at),
        progress: `${g.sessions.length} session${g.sessions.length === 1 ? '' : 's'}`,
        next: g.next,
      }))
    : kind === 'assessment'
    ? groupAssessments(records).map((g) => ({
        ...base(g.current, g.when),
        phase: g.phase,
        progress: `${g.done} of ${g.total} done`,
      }))
    : records.map((r) => ({ ...base(r, r[cfg.primary]), type: kind === 'consultation' ? r.consultation_type : r.session_type }));
  const present = new Set(rows.map((r) => r.status));
  const noun = cfg.title.toLowerCase();

  return (
    <DataTable
      rows={rows}
      columns={COLUMNS[kind]}
      getHref={`/${cfg.tab}/{id}`}
      searchKeys={['type', 'therapist', 'next']}
      views={{ ...STATUS_VIEW, options: STATUS_VIEW.options.filter((o) => present.has(o.value) || o.value === 'completed') }}
      dateFilter={DATE_FILTER}
      defaultSort={{ key: 'when', dir: 'desc' }}
      searchPlaceholder={`Search ${cfg.plural.toLowerCase()}…`}
      emptyMessage={`No ${cfg.plural.toLowerCase()} recorded yet.`}
      actions={
        <Link href={`/clients/${encodeURIComponent(contactId)}/${cfg.tab}/new`}
          className={buttonClasses({ size: 'sm' })}>
          <Plus className="w-4 h-4" aria-hidden="true" /> New {noun}
        </Link>
      }
    />
  );
}

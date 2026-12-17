import { requireArea } from '@/lib/guard';
import { AREA_OF } from '@/components/clinical/recordKinds';
import { listAllRecords, therapistNamer } from '@/lib/services/clinicalService';
import { getClients, getTherapists } from '@/lib/services/clientService';
import PageHeader from '@/components/ui/PageHeader';
import DataTable from '@/components/ui/DataTable';
import LoadError from '@/components/ui/LoadError';
import { shortId } from '@/lib/utils';
import { RECORD_KINDS } from './recordKinds';
import { groupAssessments, COMPLETED_PHASE } from './assessmentGroups';
import { groupSessions } from './sessionGroups';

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
const TYPE_LABEL = { consultation: 'Type', session: 'Type' };

// One module per record kind (Consultations, Assessments, Sessions): every client's records in one list.
export default async function AllRecordsPage({ kind, basePath }) {
  const session = await requireArea(AREA_OF[kind]);
  const cfg = RECORD_KINDS[kind];
  let records;
  try {
    records = await listAllRecords(kind);
  } catch (err) {
    return (
      <div className="p-4 sm:p-8">
        <PageHeader title={cfg.plural} />
        <LoadError error={err} href={basePath} what={cfg.plural.toLowerCase()} />
      </div>
    );
  }
  const isAdmin = session.roles.includes('admin');
  const [clients, therapists] = await Promise.all([
    getClients().catch(() => []),
    isAdmin || kind === 'assessment' ? getTherapists().catch(() => []) : [], // assessments show their handler to everyone
  ]);
  const clientName = new Map(clients.map((c) => [c.id, c.name]));
  const nameOf = therapistNamer(session, therapists);

  const person = (r) => ({ name: clientName.get(r.contact_id) || `Client ${shortId(r.contact_id)}` });
  // Assessments and therapy: one row per case (all its stages / sessions), showing where it has got to.
  let rows;
  if (kind === 'assessment') {
    rows = groupAssessments(records).map((g) => ({
      id: g.current.id,
      contactId: g.current.contact_id,
      person: person(g.current),
      when: g.when,
      phase: g.phase,
      progress: `${g.done} of ${g.total} done`,
      therapist: nameOf(g.current.therapist_id) ?? '',
      status: g.current.status,
    }));
  } else if (kind === 'session') {
    rows = groupSessions(records).map((g) => ({
      id: g.latest.id,
      contactId: g.latest.contact_id,
      person: person(g.latest),
      when: g.latest.start_at,
      progress: `${g.sessions.length} session${g.sessions.length === 1 ? '' : 's'}`,
      next: g.next,
      therapist: nameOf(g.latest.therapist_id) ?? '',
      status: g.latest.status,
    }));
  } else {
    rows = records.map((r) => ({
      id: r.id,
      contactId: r.contact_id,
      person: person(r),
      when: r[cfg.primary],
      type: r.consultation_type ?? '',
      therapist: nameOf(r.therapist_id) ?? '',
      status: r.status,
    }));
  }
  const columns = [
    { key: 'person', label: 'Client', type: 'person', sortable: true },
    ...(kind === 'assessment'
      ? [
          { key: 'phase', label: 'Current stage', sortable: true },
          { key: 'progress', label: 'Progress', hideBelow: 'md' },
          { key: 'when', label: 'Last activity', type: 'datetime', sortable: true, hideBelow: 'sm' },
        ]
      : kind === 'session'
        ? [
            { key: 'progress', label: 'Sessions', hideBelow: 'sm' },
            { key: 'when', label: 'Latest session', type: 'datetime', sortable: true },
            { key: 'next', label: 'Next session', type: 'date', hideBelow: 'md' },
          ]
        : [{ key: 'when', label: 'Date', type: 'datetime', sortable: true }]),
    ...(kind === 'session' || kind === 'assessment' ? [] : [{ key: 'type', label: TYPE_LABEL[kind], sortable: true, hideBelow: 'lg' }]),
    ...(isAdmin || kind === 'assessment' ? [{ key: 'therapist', label: kind === 'assessment' ? 'Handler' : 'Therapist', sortable: true, hideBelow: 'lg' }] : []),
    { key: 'status', label: 'Status', type: 'badge', sortable: true },
  ];
  const present = new Set(rows.map((r) => r.status));
  const viewConfig = kind === 'assessment'
    ? { key: 'phase', options: [...new Set([...rows.map((r) => r.phase), COMPLETED_PHASE])].map((p) => ({ value: p, label: p })) }
    : { ...STATUS_VIEW, options: STATUS_VIEW.options.filter((o) => present.has(o.value) || o.value === 'completed') };

  return (
    <div className="p-4 sm:p-8">
      <PageHeader title={cfg.plural} count={rows.length} />
      <DataTable
        rows={rows}
        columns={columns}
        getHref={`/${cfg.tab}/{id}`}
        searchKeys={['person', 'type', 'therapist']}
        views={viewConfig}
        dateFilter={DATE_FILTER}
        defaultSort={{ key: 'when', dir: 'desc' }}
        searchPlaceholder={`Search ${cfg.plural.toLowerCase()}…`}
        exportName={cfg.tab}
        emptyMessage={`No ${cfg.plural.toLowerCase()} recorded yet. Add them from a client's page.`}
        noMatchMessage={`No ${cfg.plural.toLowerCase()} match your search or filters.`}
      />
    </div>
  );
}

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireArea } from '@/lib/guard';
import { AREA_OF } from '@/components/clinical/recordKinds';
import { can } from '@/lib/access';
import { getClient } from '@/lib/services/clientService';
import { getRecord, listRecords, getTherapistNames, therapistNamer } from '@/lib/services/clinicalService';
import { listPrescriptions } from '@/lib/services/prescriptionService';
import { friendlyError } from '@/lib/api/errors';
import { RECOMMENDED_NEXT_LABELS } from '@/lib/api/enums';
import { formatDateTime, formatDate } from '@/lib/utils';
import BackLink from '@/components/ui/BackLink';
import Badge from '@/components/ui/Badge';
import SessionNotes from './SessionNotes';
import PrescriptionCard from './PrescriptionCard';
import FieldList from './FieldList';
import SessionLayout from './SessionLayout';
import { Pencil } from 'lucide-react';
import { RECORD_KINDS, recordWhen } from './recordKinds';
import { groupSessions } from './sessionGroups';

export function noticeText(sp, warning) {
  if (warning) return warning;
  if (sp?.notice === 'saved') return 'Changes saved.';
  if (sp?.notice === 'stage-completed') return 'Stage completed. Its appointment is now closed; the next stage can be booked.';
  if (sp?.notice === 'completed') return 'Completed. Its appointment is now closed and the coordinator will confirm the recommended next step.';
  return null;
}

// Read-only view of a consultation or session: what was recorded, with Edit to open the form.
export default async function RecordOverview({ kind, recordId, sp = {} }) {
  const session = await requireArea(AREA_OF[kind]);
  const cfg = RECORD_KINDS[kind];
  const back = <BackLink href={`/${cfg.tab}`}>{cfg.plural}</BackLink>;

  let record;
  let loadError = null;
  try {
    record = await getRecord(kind, recordId);
  } catch (e) {
    loadError = friendlyError(e);
  }
  if (!loadError && !record) notFound();
  if (loadError) {
    return (
      <div className="px-4 sm:px-8 py-8 max-w-3xl mx-auto w-full space-y-4">
        {back}
        <div role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <p className="font-medium">Couldn&apos;t load this {cfg.title.toLowerCase()}.</p>
          <p className="mt-1">{loadError}</p>
        </div>
      </div>
    );
  }

  const id = record.contact_id;
  const isAdmin = session.roles.includes('admin');
  // Prescriptions are fetched only for roles that may see them; for anyone else the data is never requested.
  const showRx = kind === 'consultation' && can(session.roles, 'prescriptions');
  const [client, names, siblings, rx] = await Promise.all([
    getClient(id).catch(() => null),
    getTherapistNames(session, id),
    kind === 'session' ? listRecords('session', id).catch(() => [record]) : [],
    showRx ? listPrescriptions(record.id).then((data) => ({ data }), (e) => ({ error: friendlyError(e) })) : null,
  ]);
  // Therapy: every session of the case is a tab; ?s= picks one (default: the one that was opened).
  const tabs = kind === 'session'
    ? groupSessions(record.case_id ? siblings.filter((r) => r.case_id === record.case_id) : [record])[0].sessions
    : [];
  if (kind === 'session' && !tabs.some((t) => t.id === record.id)) tabs.push({ ...record, number: tabs.length + 1 });
  if (kind === 'session') {
    const want = typeof sp?.s === 'string' ? tabs.find((t) => t.id === sp.s) : null;
    if (want) record = want;
  }
  const therapist = therapistNamer(session, names.all)(record.therapist_id);
  const canWrite = isAdmin || record.therapist_id === session.id;
  const canEdit = canWrite && record.status !== 'cancelled';
  const warning = typeof sp?.warning === 'string' ? sp.warning.slice(0, 200) : null;
  const notice = noticeText(sp, warning);

  const show = (f) => {
    const v = record[f.key];
    if (v == null || v === '') return '';
    if (f.type === 'date') return formatDate(v);
    if (f.key === 'duration_minutes') return `${v} minutes`;
    return String(v);
  };
  // The consultation's recommended next step (with the coordinator's decision) sits on the follow-up row.
  const followUp = (f) => {
    const text = show(f);
    if (kind !== 'consultation' || record.status !== 'completed' || !record.recommended_next) return text;
    return (
      <span className="flex flex-wrap items-center gap-2">
        {RECOMMENDED_NEXT_LABELS[record.recommended_next] ?? record.recommended_next}
        {record.recommendation_status && <Badge status={record.recommendation_status} />}
        {text && <span className="basis-full text-plum-muted whitespace-pre-wrap">{text}</span>}
      </span>
    );
  };
  // A next session only exists once the session is completed.
  const fieldItems = cfg.fields
    .filter((f) => kind !== 'session' || f.key !== 'next_session_date' || record.status === 'completed')
    .map((f) => ({ key: f.key, label: f.label, value: f.key === 'follow_up_recommendation' ? followUp(f) : show(f) }));
  const items = kind === 'session'
    ? [{ key: 'end_at', label: 'Ends', value: record.end_at ? formatDateTime(record.end_at) : '' }, ...fieldItems]
    : fieldItems;
  const editBase = canEdit ? `/${cfg.tab}/${record.id}/edit` : null;

  if (kind === 'session') {
    return (
      <SessionLayout record={record} tabs={tabs} client={client} clientId={id} therapist={therapist} notice={notice}
        canWrite={canWrite} canEdit={canEdit} />
    );
  }

  const btn = 'inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg border transition-colors';

  return (
    <div className="px-4 sm:px-8 py-8 max-w-4xl mx-auto w-full space-y-6 text-sm">
      {back}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="t-page-title">
            {kind === 'session' && record.number ? `Session ${record.number}` : cfg.title}
          </h1>
          <p className="t-page-sub">{recordWhen(kind, record)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {record.case_id && <Link href={`/cases/${record.case_id}`} className={`${btn} border-brand text-plum hover:bg-brand/10`}>View case</Link>}
          {canEdit && (
            <Link href={`/${cfg.tab}/${record.id}/edit`} className={`${btn} border-plum-muted/70 bg-white text-ink hover:bg-brand/10`}>
              <Pencil className="w-4 h-4" aria-hidden="true" /> Edit
            </Link>
          )}
        </div>
      </header>

      <section className="bg-white rounded-xl border border-lilac/30 p-6 grid grid-cols-2 sm:grid-cols-3 gap-6">
        <div>
          <p className="t-label">Status</p>
          <p className="mt-1.5"><Badge status={record.status} /></p>
        </div>
        <div>
          <p className="t-label">Client</p>
          <p className="mt-1 font-semibold text-ink">
            {client ? <Link href={`/clients/${id}`} className="hover:underline">{client.name}</Link> : '—'}
          </p>
        </div>
        <div>
          <p className="t-label">Therapist</p>
          <p className="mt-1 font-semibold text-ink">{therapist || '—'}</p>
        </div>
        {kind === 'session' && (
          <div>
            <p className="t-label">Therapy</p>
            <p className="mt-1.5 flex items-center gap-2"><Badge status={record.therapy_type ?? 'direct'} />
              {tabs.length > 1 && <span className="text-sm text-plum-muted">{tabs.length} sessions</span>}</p>
          </div>
        )}
      </section>

      {tabs.length > 0 && (
        <nav aria-label="Sessions" className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <Link key={t.id} href={`/sessions/${t.id}`} scroll={false} aria-current={t.id === record.id ? 'page' : undefined}
              className={`inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg border ${
                t.id === record.id ? 'bg-brand text-mist border-brand' : 'bg-white text-plum-muted border-lilac hover:bg-brand/10'}`}>
              Session {t.number}
              <span className="text-xs opacity-80">{formatDate(t.start_at)}</span>
            </Link>
          ))}
        </nav>
      )}

      {notice && <p role="status" className="text-sm text-plum bg-brand/20 rounded-lg px-3 py-2">{notice}</p>}

      <section className="bg-white rounded-xl border border-lilac/30 p-6">
        <h2 className="t-card-title mb-3">Details</h2>
        <FieldList items={items} editBase={editBase} />
      </section>

      {showRx && (rx.error
        ? <p role="alert" className="text-sm text-red-700">Couldn&apos;t load the prescriptions: {rx.error}</p>
        : <PrescriptionCard consultationId={record.id} prescriptions={rx.data} userId={session.id} isAdmin={isAdmin}
          canAdd={record.status !== 'cancelled' && record.status !== 'no_show'} />)}

      {kind === 'session' && <SessionNotes sessionId={record.id} contactId={id} status={record.status} canWrite={canWrite} />}
    </div>
  );
}

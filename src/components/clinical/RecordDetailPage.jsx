import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireArea } from '@/lib/guard';
import { getClient } from '@/lib/services/clientService';
import { getRecord, getTherapistNames, therapistNamer } from '@/lib/services/clinicalService';
import { getCases } from '@/lib/services/caseService';
import { friendlyError } from '@/lib/api/errors';
import { RECOMMENDED_NEXT_LABELS } from '@/lib/api/enums';
import BackLink from '@/components/ui/BackLink';
import Badge from '@/components/ui/Badge';
import RecordEditor from '@/components/clinical/RecordEditor';
import { stageName } from '@/lib/assessmentPlan';
import { KIND_BY_TAB, RECORD_KINDS, recordWhen, AREA_OF } from '@/components/clinical/recordKinds';

// A record's own page: /consultations/[id], /assessments/[id], /sessions/[id]. The client comes from the record.
export default async function RecordDetailPage({ kind, recordId, sp = {}, editing = false }) {
  const session = await requireArea(AREA_OF[kind]);
  const cfg = RECORD_KINDS[kind];
  const tab = cfg.tab;

  // Always fresh. A 404 means it isn't yours (or doesn't exist): never reveal which.
  let record;
  let loadError = null;
  try {
    record = await getRecord(kind, recordId);
  } catch (e) {
    if (e?.status === 404) notFound();
    loadError = friendlyError(e);
  }
  if (!loadError && !record) notFound();
  const id = record?.contact_id;

  const back = editing
    ? <BackLink href={`/${tab}/${recordId}`}>{cfg.title} overview</BackLink>
    : <BackLink href={`/${tab}`}>{cfg.plural}</BackLink>;
  if (loadError) {
    return (
      <div className="px-4 sm:px-8 py-8 max-w-3xl mx-auto w-full space-y-4">
        {back}
        <div role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <p className="font-medium">Couldn&apos;t load this {cfg.title.toLowerCase()}.</p>
          <p className="mt-1">{loadError}</p>
          <Link href={`/${tab}/${recordId}`} className="mt-2 inline-block font-medium underline">Try again</Link>
        </div>
      </div>
    );
  }

  const isAdmin = session.roles.includes('admin');
  const [client, cases, names] = await Promise.all([
    getClient(id).catch(() => null),
    getCases({ contactId: id }).catch(() => []),
    getTherapistNames(session, id),
  ]);
  const therapist = therapistNamer(session, names.all)(record.therapist_id);
  const warning = typeof sp?.warning === 'string' ? sp.warning.slice(0, 200) : null;
  const initialNotice = warning
    ?? (sp?.notice === 'completed'
      ? 'Consultation completed. Its appointment is now closed and the coordinator will confirm the recommended next step.'
      : null);

  return (
    <div className="px-4 sm:px-8 py-8 max-w-3xl mx-auto w-full space-y-5">
      {back}
      <header className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="t-page-title">{kind === 'assessment' && record.stage ? stageName(record.stage, record.plan_count) : cfg.title}, {recordWhen(kind, record)}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-plum-muted">
          <Badge status={record.status} />
          {kind === 'session' && <Badge status={record.therapy_type ?? 'direct'} />}
          {client && <Link href={`/clients/${id}`} className="font-medium text-plum hover:underline">{client.name}</Link>}
          {therapist && <span>Therapist: {therapist}</span>}
          {(kind === 'consultation' || (kind === 'assessment' && record.is_review)) && record.status === 'completed' && record.recommendation_status && record.recommended_next && (
            <span className="inline-flex items-center gap-1.5">
              Next: {RECOMMENDED_NEXT_LABELS[record.recommended_next] ?? '—'} <Badge status={record.recommendation_status} />
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {record.case_id && <Link href={`/cases/${record.case_id}`} className="font-medium text-plum hover:underline">View case</Link>}
        </div>
      </header>
      <RecordEditor kind={kind} contactId={id} record={record} userId={session.id} isAdmin={isAdmin}
        therapists={names.options} cases={cases} initialNotice={initialNotice}
        focusKey={typeof sp?.field === 'string' ? sp.field : undefined} />
    </div>
  );
}

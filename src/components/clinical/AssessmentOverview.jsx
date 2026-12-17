import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireArea } from '@/lib/guard';
import { getClient } from '@/lib/services/clientService';
import { getRecord, listRecords, getTherapistNames, therapistNamer } from '@/lib/services/clinicalService';
import { friendlyError } from '@/lib/api/errors';
import { formatDateTime } from '@/lib/utils';
import BackLink from '@/components/ui/BackLink';
import Badge from '@/components/ui/Badge';
import { assessmentCountOf, stageNames } from '@/lib/assessmentPlan';
import { noticeText } from './RecordOverview';

// One case's assessments (the planned ones plus the review): when, who handles each, and whether it is done.
// No clinical content is collected.
export default async function AssessmentOverview({ recordId, sp = {} }) {
  const session = await requireArea('assessments');
  const back = <BackLink href="/assessments">Assessments</BackLink>;

  let record;
  let loadError = null;
  try {
    record = await getRecord('assessment', recordId);
  } catch (e) {
    loadError = friendlyError(e);
  }
  if (!loadError && !record) notFound();
  if (loadError) {
    return (
      <div className="px-4 sm:px-8 py-8 max-w-3xl mx-auto w-full space-y-4">
        {back}
        <div role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <p className="font-medium">Couldn&apos;t load this assessment.</p>
          <p className="mt-1">{loadError}</p>
        </div>
      </div>
    );
  }

  const id = record.contact_id;
  const isAdmin = session.roles.includes('admin');
  const [client, all, names] = await Promise.all([
    getClient(id).catch(() => null),
    listRecords('assessment', id).catch(() => [record]),
    getTherapistNames(session, id),
  ]);
  const nameOf = therapistNamer(session, names.all);
  const mine = record.case_id ? all.filter((r) => r.case_id === record.case_id) : [record];
  const byStage = new Map(mine.filter((r) => r.stage).map((r) => [r.stage, r]));
  if (record.stage) byStage.set(record.stage, record);
  const notice = noticeText(sp, typeof sp?.warning === 'string' ? sp.warning.slice(0, 200) : null);
  const stages = stageNames(assessmentCountOf(record.plan_count));
  const total = stages.length;
  const done = [...byStage.values()].filter((r) => r.status === 'completed').length;

  const btn = 'inline-flex items-center px-4 py-2 text-sm font-semibold rounded-lg border transition-colors';

  return (
    <div className="px-4 sm:px-8 py-8 max-w-4xl mx-auto w-full space-y-6 text-sm">
      <BackLink href="/assessments">Back to assessments</BackLink>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="t-page-title">Assessment</h1>
          {client && <p className="t-page-sub">{client.name}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {client && <Link href={`/clients/${id}`} className={`${btn} border-brand text-plum hover:bg-brand/10`}>View client</Link>}
          {record.case_id && <Link href={`/cases/${record.case_id}`} className={`${btn} border-brand text-plum hover:bg-brand/10`}>View case</Link>}
        </div>
      </header>

      {notice && <p role="status" className="text-sm text-plum bg-brand/20 rounded-lg px-3 py-2">{notice}</p>}

      <section className="bg-white rounded-xl border border-lilac/30 p-6 space-y-3" aria-label="Assessment progress">
        <div className="flex items-center justify-between gap-3">
          <p className="font-semibold text-ink">{done} of {total} completed</p>
          <span className={`rounded-full px-3 py-0.5 text-xs font-medium border ${done === total ? 'bg-success-soft text-success-ink border-success/30' : 'bg-lilac-soft text-plum-muted border-lilac'}`}>
            {done === total ? 'All complete' : 'In progress'}
          </span>
        </div>
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
          {stages.map((name, i) => (
            <div key={name} title={name}
              className={`h-1.5 rounded-full ${byStage.get(i + 1)?.status === 'completed' ? 'bg-success' : 'bg-lilac/50'}`} />
          ))}
        </div>
      </section>

      <ol className="space-y-6">
        {stages.map((name, i) => {
          const stage = i + 1;
          const r = byStage.get(stage);
          const canEdit = r && r.status !== 'cancelled' && (isAdmin || r.therapist_id === session.id);
          return (
            <li key={stage} className="bg-white rounded-xl border border-lilac/30 p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="t-card-title">{name}</h2>
                    {r ? <Badge status={r.status} /> : <span className="text-sm text-plum-muted">Not started</span>}
                  </div>
                  {r && (
                    <p className="mt-1 text-sm text-plum-muted">
                      {formatDateTime(r.assessment_date)}{nameOf(r.therapist_id) ? ` · Handled by ${nameOf(r.therapist_id)}` : ''}
                    </p>
                  )}
                </div>
                {canEdit && (
                  <Link href={`/assessments/${r.id}/edit`} className={`${btn} border-plum-muted/70 bg-white text-ink hover:bg-brand/10`}>{r.status === 'completed' ? 'Edit' : 'Update status'}</Link>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

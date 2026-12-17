import Link from 'next/link';
import Badge from '@/components/ui/Badge';
import { PATHWAY_LABELS } from '@/lib/api/enums';
import AssessmentPlanEditor from './AssessmentPlanEditor';

const UNIT = { consultation: ['consultation', 'consultations'], assessment: ['assessment', 'assessments'], therapy: ['session', 'sessions'] };

// "Paid for and booked": what the case has paid for and how much of it is booked. Read-only: payment is recorded
// on invoices (Invoices → Mark paid / Waive) and counted from their lines, so only what was invoiced can be booked.
export default function CaseInformation({ caseId, contactId, pathway, stage, entitlements, assessmentCount, assessmentStage, assessmentDone, canInvoice, canEditPlan = false, awaitingCoordinator = false }) {
  const closed = stage === 'closed';
  const byCat = Object.fromEntries(entitlements.map((e) => [e.category, e]));
  const showAssessment = pathway === 'assessment' || byCat.assessment?.paid > 0 || stage === 'assessment';
  const rows = entitlements.filter((e) => e.paid > 0 || e.category === pathway || (e.category === 'assessment' && showAssessment));
  const newInvoice = `/invoices/new?contact=${encodeURIComponent(contactId)}&case=${encodeURIComponent(caseId)}`;

  return (
    <ul className="divide-y divide-lilac/30">
      {rows.map((e) => (
        <li key={e.category} className="py-5 first:pt-0 last:pb-0 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2.5">
              <span className="t-card-title">{PATHWAY_LABELS[e.category]}</span>
              <Badge status={e.paymentStatus} />
            </div>
            {e.paid > 0 && (
              <span className="text-sm text-plum-muted">
                {e.booked} of {e.paid} {UNIT[e.category][e.paid === 1 ? 0 : 1]} booked · {e.remaining} left
              </span>
            )}
          </div>
          {e.paid > 0 && (
            <div className="h-2 rounded-full bg-lilac/40 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={e.paid}
              aria-valuenow={e.booked} aria-label={`${PATHWAY_LABELS[e.category]} booked`}>
              <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (e.booked / e.paid) * 100)}%` }} />
            </div>
          )}
          {e.paid === 0 ? (
            <p className="text-sm text-plum-muted">
              Nothing is paid for yet, so {PATHWAY_LABELS[e.category].toLowerCase()} can’t be booked.{' '}
              {canInvoice && (e.category === 'assessment' && awaitingCoordinator
                ? <span>Assign the assessment coordinator first.</span>
                : <Link href={`${newInvoice}&step=${e.category}`} className="font-medium text-plum hover:underline">Create invoice →</Link>)}
            </p>
          ) : e.remaining === 0 && e.category !== 'assessment' && canInvoice ? (
            <p className="text-sm text-plum-muted">
              Everything paid for is booked.{' '}
              <Link href={`${newInvoice}&step=${e.category}`} className="font-medium text-plum hover:underline">Invoice more →</Link>
            </p>
          ) : null}
          {e.category === 'assessment' && (
            <AssessmentPlanEditor caseId={caseId} count={assessmentCount} booked={e.booked} done={assessmentDone}
              nextStage={assessmentStage} canEdit={canEditPlan} closed={closed} />
          )}
        </li>
      ))}
    </ul>
  );
}

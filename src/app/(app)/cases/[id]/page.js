import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSession } from '@/lib/session';
import { can, isClinician } from '@/lib/access';
import { getCase } from '@/lib/services/caseService';
import { getClient, getAssignments, getTherapists } from '@/lib/services/clientService';
import { getBillers } from '@/lib/services/staffService';
import { getInvoices } from '@/lib/services/invoiceService';
import { formatDate, formatDateTime, shortId } from '@/lib/utils';
import BackLink from '@/components/ui/BackLink';
import Badge from '@/components/ui/Badge';
import StageTracker from '@/components/ui/StageTracker';
import { journeyOf } from '@/components/cases/caseJourney';
import { PATHWAY_LABELS } from '@/lib/api/enums';
import { ArrowRight } from 'lucide-react';
import ClientAssignments from '@/components/clients/ClientAssignments';
import CaseActions from '@/components/cases/CaseActions';
import LoadError from '@/components/ui/LoadError';
import ConfirmNextCard from '@/components/cases/ConfirmNextCard';
import CaseInformation from '@/components/cases/CaseInformation';
import CloseCase from '@/components/cases/CloseCase';
import NextStepCard from '@/components/cases/NextStepCard';
import AssessmentCoordinatorCard from '@/components/cases/AssessmentCoordinatorCard';

function Card({ title, children, action }) {
  return (
    <section className="bg-white rounded-xl border border-lilac/30 p-6 space-y-4">
      {title && (
        <div className="flex items-center justify-between gap-3">
          <h3 className="t-card-title">{title}</h3>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const label = 't-label';

export default async function CaseDetailPage({ params }) {
  const { id } = await params;
  const session = await getSession();
  const manage = can(session.roles, 'casesManage');
  const clinical = can(session.roles, 'clinical');

  let c;
  try {
    c = await getCase(id);
  } catch (err) {
    return <LoadError error={err} href={`/cases/${id}`} what="this case" />;
  }
  if (!c) notFound(); // therapists get 404 for other therapists' cases
  // Server-side only: client components never receive the clinical consultation id.
  const showConsultationLink = clinical && !!c.consultationId;
  delete c.consultationId;

  const canInvoice = can(session.roles, 'invoices');
  const recommendsAssessment = c.stage === 'awaiting_confirmation' && c.recommendedNext === 'assessment';
  const showAssessment = c.pathway === 'assessment' || c.assessmentDone > 0 || c.stage === 'assessment' || c.stage === 'assessment_done' || recommendsAssessment;
  const isOps = manage; // admin and coordinators pick who assessments are billed under
  // Who can be assigned depends on the step: a consultation is the admin's or a consultant's, anything else
  // any clinician's or the admin's.
  const step = c.stage === 'awaiting_confirmation' && c.recommendedNext && c.recommendedNext !== 'none'
    ? c.recommendedNext
    : ['triaged', 'consultation_scheduled', 'consultation_done'].includes(c.stage) ? 'consultation'
    : ['assessment', 'assessment_done'].includes(c.stage) ? 'assessment' : 'therapy';
  const [client, assignments, therapists, caseInvoices, staff] = await Promise.all([
    getClient(c.contactId).catch(() => null),
    manage ? getAssignments(c.contactId).catch(() => []) : [],
    manage && step !== 'assessment' ? getTherapists(step).catch(() => []) : [],
    canInvoice ? getInvoices({ contactId: c.contactId }).catch(() => []) : [],
    isOps && showAssessment ? getBillers().catch(() => []) : [],
  ]);
  const billers = staff;
  const awaitingCoordinator = step === 'assessment' && !c.assessmentCoordinatorId; // no assessment invoice until someone is billed
  const coordinatorName = c.assessmentCoordinatorId === session.id ? 'You' : billers.find((b) => b.id === c.assessmentCoordinatorId)?.name || (c.assessmentCoordinatorId ? 'A consultant' : '');
  // The live invoices of this case (a cancelled one no longer counts).
  const liveInvoices = caseInvoices
    .filter((i) => i.caseId === c.id && i.status !== 'cancelled')
    .map((i) => ({ id: i.id, number: i.number, status: i.status }));
  const clientName = client?.name || `Client ${shortId(c.contactId)}`;
  const awaiting = manage && c.stage === 'awaiting_confirmation' && c.recommendationStatus === 'pending';
  const noAssignment = manage && !assignments.some((a) => a.status === 'active');
  const canBook = manage || isClinician(session.roles);
  const closed = c.stage === 'closed';
  const hasBooking = !!c.nextAppointment;

  const journey = journeyOf(c);
  const lastCap = c.entitlements.find((e) => e.category === (journey.lastStep ?? c.pathway));

  return (
    <div className="max-w-6xl mx-auto w-full px-4 sm:px-8 py-6 sm:py-8 space-y-6 text-sm">
      <div className="space-y-4">
        <BackLink href="/cases">Cases</BackLink>
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="t-page-title">
            <Link href={`/clients/${c.contactId}`} className="hover:underline">{clientName}</Link>
          </h2>
          <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium border ${
            closed ? 'bg-lilac/40 text-plum-muted border-lilac' : c.stage === 'awaiting_confirmation' ? 'bg-amber-100 text-amber-800 border-amber-200' : 'bg-brand/20 text-plum border-brand/40'}`}>
            {journey.summary}
          </span>
          <span className="text-sm text-plum-muted">Started as {PATHWAY_LABELS[c.pathway]?.toLowerCase() ?? c.pathway}</span>
          {!closed && <span className="ml-auto"><CloseCase caseId={c.id} hasBooking={hasBooking} /></span>}
        </div>
        <p className="t-page-sub">Opened {formatDateTime(c.createdAt)} · Updated {formatDateTime(c.updatedAt)}</p>
      </div>

      <Card>
        <StageTracker nodes={journey.nodes} />
        {closed && c.closedReason && <p className="text-plum-muted">Closed: {c.closedReason}</p>}
      </Card>

      {!closed && <CaseActions c={c} canBook={canBook} canClinical={clinical} canInvoice={canInvoice} />}

      {manage && !closed && step === 'assessment' && !c.assessmentCoordinatorId && (
        <section role="status" className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-1">
          <h3 className="t-card-title">Next step: assign the assessment coordinator</h3>
          <p className="text-sm text-plum-muted">Choose a consultant (or the admin) under &ldquo;Assessment coordinator&rdquo; below. The assessment invoice can be created once they are set, and is issued under them.</p>
        </section>
      )}

      {awaiting && (
        <ConfirmNextCard key={c.updatedAt} caseId={c.id} contactId={c.contactId} canInvoice={canInvoice} recommendedNext={c.recommendedNext}
          kind={c.recommendationKind || 'consultation'} therapists={therapists} billers={billers} assessmentCoordinatorId={c.assessmentCoordinatorId} />
      )}

      {manage && !closed && c.stage === 'assessment_done' && <NextStepCard key={c.updatedAt} caseId={c.id} />}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-6 items-start">
        <div className="space-y-6">
          <Card title="Paid for and booked">
            <CaseInformation caseId={c.id} contactId={c.contactId} pathway={c.pathway} stage={c.stage}
              entitlements={c.entitlements} assessmentCount={c.assessmentCount} assessmentStage={c.assessmentStage} assessmentDone={c.assessmentDone}
              canInvoice={canInvoice} canEditPlan={canBook} awaitingCoordinator={awaitingCoordinator} />
          </Card>

          {canInvoice && (
            <Card title="Invoices">
              {liveInvoices.length === 0 ? (
                <p className="text-plum-muted">
                  No invoices yet.{' '}
                  {awaitingCoordinator
                    ? <span>Assign the assessment coordinator to invoice the assessment.</span>
                    : <Link href={`/invoices/new?contact=${encodeURIComponent(c.contactId)}&case=${encodeURIComponent(c.id)}`}
                        className="font-medium text-plum hover:underline">Create invoice →</Link>}
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {liveInvoices.map((inv) => (
                    <li key={inv.id}>
                      <Link href={`/invoices/${inv.id}`}
                        className="flex items-center gap-3 rounded-lg border border-lilac/30 bg-mist/40 px-4 py-3 hover:bg-mist transition-colors">
                        <span className="font-medium text-ink">{inv.number}</span>
                        <span className="ml-auto flex items-center gap-3"><Badge status={inv.status} /><ArrowRight className="w-4 h-4 text-plum-muted" aria-hidden="true" /></span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card title="Status">
            <div className="space-y-4">
              <div>
                <p className={label}>Current stage</p>
                <p className="mt-0.5 font-semibold text-ink">{journey.summary}</p>
              </div>
              <div>
                <p className={label}>Payment{journey.lastStep ? ` · ${PATHWAY_LABELS[journey.lastStep]}` : ''}</p>
                <p className="mt-1">
                  {lastCap?.paid > 0 || lastCap?.paymentStatus ? <Badge status={lastCap.paymentStatus} /> : <span className="text-plum-muted">Not started</span>}
                </p>
              </div>
            </div>
          </Card>

          {showAssessment && (
            <Card title="Assessment coordinator">
              <AssessmentCoordinatorCard caseId={c.id} currentId={c.assessmentCoordinatorId} currentName={coordinatorName}
                options={isOps && !closed ? billers : null} />
            </Card>
          )}

          {manage && step !== 'assessment' && (
            <Card title={step === 'consultation' ? 'Assigned consultant' : 'Assigned therapist'}>
              {noAssignment && (
                <p role="status" className="text-sm font-medium text-amber-800 bg-amber-100 border border-amber-200 rounded-lg px-3 py-2">
                  Assign {step === 'consultation' ? 'a consultant' : 'a therapist'} before booking.
                </p>
              )}
              <ClientAssignments contactId={c.contactId} assignments={assignments} therapists={therapists} currentUserId={session.id} step={step} />
            </Card>
          )}

          <Card title="Triage notes">
            <p className="text-ink whitespace-pre-line break-words">
              {c.triageNotes || <span className="text-plum-muted">No triage notes.</span>}
            </p>
            <p className={label}>
              Coordinator: {c.coordinatorId ? (c.coordinatorId === session.id ? 'You' : c.coordinatorName || 'Another coordinator') : 'Unassigned'}
            </p>
          </Card>

          <Card title="Recommendation">
            {c.recommendedNext ? (
              <div className="flex items-center gap-2 flex-wrap text-ink">
                {c.recommendedNext === 'none' ? 'Therapist recommended no further step' : <>Therapist recommended <Badge status={c.recommendedNext} /></>}
                {c.recommendationStatus && <Badge status={c.recommendationStatus} />}
              </div>
            ) : (
              <p className="text-plum-muted">No recommendation yet.</p>
            )}
            {showConsultationLink && (
              <Link href={`/clients/${c.contactId}?tab=${c.recommendationKind === 'assessment' ? 'assessments' : 'consultations'}`} className="text-sm text-plum hover:underline">
                Open clinical record →
              </Link>
            )}
          </Card>

          <Card title="Next appointment">
            {c.nextAppointment ? (
              <Link href={`/calendar/appointments/${c.nextAppointment.id}`} className="text-plum hover:underline">
                {formatDateTime(c.nextAppointment.startAt)} · <Badge status={c.nextAppointment.type} />
              </Link>
            ) : (
              <p className="text-plum-muted">Nothing booked.</p>
            )}
          </Card>

          {(c.nextSessionDate || c.stage === 'therapy') && (
            <Card title="Next session suggested">
              {c.nextSessionDate ? (
                <p className="text-ink">
                  {formatDate(c.nextSessionDate)} <span className="text-plum-muted">· suggested by the therapist; book it from Book therapy above.</span>
                </p>
              ) : (
                <p className="text-plum-muted">None suggested.</p>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

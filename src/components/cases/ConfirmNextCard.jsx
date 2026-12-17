'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import { SelectField } from '@/components/ui/Field';
import { confirmNextAction } from '@/lib/actions/caseActions';
import { RECOMMENDED_NEXT_LABELS } from '@/lib/api/enums';

const OUTCOME = { assessment: 'assessment', therapy: 'therapy', none: 'closed' };

// Coordinator decision on the therapist's structured recommendation. `therapists` is [{id,name,activeClients}].
export default function ConfirmNextCard({ caseId, contactId, canInvoice, recommendedNext, kind = 'consultation', therapists, billers = [], assessmentCoordinatorId = '' }) {
  const router = useRouter();
  const [therapistId, setTherapistId] = useState('');
  const [coordinatorId, setCoordinatorId] = useState(assessmentCoordinatorId || '');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(null);
  // An assessment takes a coordinator (billed under them; each session's handler is chosen at booking); therapy takes a therapist.
  const takesCoordinator = recommendedNext === 'assessment';
  const takesTherapist = recommendedNext === 'therapy';

  async function decide(decision) {
    setBusy(true);
    setError(null);
    const body = { decision };
    if (decision === 'confirm' && takesTherapist && therapistId) body.therapistId = therapistId;
    if (decision === 'confirm' && takesCoordinator) {
      if (!coordinatorId) {
        setBusy(false);
        setError('Choose the assessment coordinator.');
        return;
      }
      body.assessmentCoordinatorId = coordinatorId;
    }
    const res = await confirmNextAction(caseId, body);
    setBusy(false);
    if (res.ok) {
      setDone(true);
    } else {
      setError(res.error);
      router.refresh(); // 409 means someone already actioned it: reload the true state
      return;
    }
    router.refresh();
  }

  return (
    <section className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-4" aria-labelledby="confirm-next-h">
      <h3 id="confirm-next-h" className="t-card-title">
        Therapist recommends: {RECOMMENDED_NEXT_LABELS[recommendedNext] ?? recommendedNext}
      </h3>
      <ul className="text-sm text-plum-muted space-y-1 list-disc pl-5">
        <li><strong>Confirm</strong> moves the case to {OUTCOME[recommendedNext] ?? 'the next step'}. {takesTherapist || takesCoordinator ? 'That step then needs payment before it can be booked.' : ''}</li>
        <li><strong>Decline</strong> moves the case back to &lsquo;{kind === 'assessment' ? 'Assessment' : 'Consultation'} done&rsquo;. The therapist can then recommend a different next step, or you can close the case.</li>
      </ul>
      {takesCoordinator && (
        <SelectField label="Assessment coordinator *" id="confirm-coordinator" value={coordinatorId}
          onChange={(e) => setCoordinatorId(e.target.value)} placeholder="Choose a consultant" disabled={busy || done}
          hint="A consultant or the admin. Assessments are invoiced under them; who handles each session is chosen when it is booked."
          options={billers.map((b) => ({ value: b.id, label: b.name }))} />
      )}
      {takesTherapist && (
        <SelectField label={`${recommendedNext === 'consultation' ? 'Consultant' : 'Therapist'} for this step (optional)`} id="confirm-therapist" value={therapistId}
          onChange={(e) => setTherapistId(e.target.value)} placeholder="Keep current assignment" disabled={busy || done}
          options={therapists.map((t) => ({ value: t.id, label: `${t.name} (${t.activeClients} active)` }))} />
      )}
      <div className="flex gap-2 flex-wrap">
        <Button onClick={() => decide('confirm')} disabled={busy || done}>{busy ? 'Working…' : 'Confirm'}</Button>
        <Button variant="secondary" onClick={() => decide('decline')} disabled={busy || done}>Decline</Button>
      </div>
      {done && (takesTherapist || takesCoordinator) && canInvoice && (
        <p className="text-sm text-plum-muted">
          Confirmed.{' '}
          <Link href={`/invoices/new?contact=${encodeURIComponent(contactId)}&case=${encodeURIComponent(caseId)}&step=${recommendedNext}`}
            className="font-medium text-plum underline">Create the {recommendedNext} invoice →</Link>
        </p>
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </section>
  );
}

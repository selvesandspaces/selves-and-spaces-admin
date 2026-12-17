'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, X } from 'lucide-react';
import Button from '@/components/ui/Button';
import { setAssessmentPlanAction } from '@/lib/actions/caseActions';
import { MAX_ASSESSMENTS, stageNames } from '@/lib/assessmentPlan';
import { cn } from '@/lib/utils';

// The case's assessment plan: Assessment 1..N and then the review. A new case starts with three; "Add assessment" puts
// another before the review, and an assessment that is not booked yet can be dropped. Booked and finished ones stay,
// and once the review is booked the plan is fixed (the API enforces both).
export default function AssessmentPlanEditor({ caseId, count, booked, done, nextStage, canEdit, closed }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const names = stageNames(count);
  const total = names.length;
  const reviewBooked = booked >= total;
  const editable = canEdit && !closed && !reviewBooked;

  async function change(next) {
    setBusy(true);
    setError(null);
    const res = await setAssessmentPlanAction(caseId, next);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      if (res.status === 409) router.refresh();
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <ol className="space-y-2.5 pt-1">
        {names.map((name, i) => {
          const isReview = i === total - 1;
          const isDone = i < done;
          const isBooked = !isDone && i < booked;
          const isNext = !isDone && !isBooked && nextStage === i + 1;
          const removable = editable && !isReview && i >= booked && count > 1;
          return (
            <li key={name} className="flex items-center gap-3">
              <span className={cn(
                'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold flex-shrink-0',
                isDone ? 'bg-success text-white' : isBooked || isNext ? 'bg-brand/30 text-plum' : 'bg-lilac/30 text-plum-muted'
              )}>{i + 1}</span>
              <span className={cn(isDone ? 'text-ink' : 'text-plum-muted')}>{name}</span>
              <span className={cn('ml-auto text-sm', isDone ? 'text-plum font-medium' : 'text-plum-muted')}>
                {isDone ? 'Completed' : isBooked ? 'Booked' : isNext ? 'Next to book' : ''}
              </span>
              {removable && (
                <button type="button" onClick={() => change(count - 1)} disabled={busy} aria-label={`Remove ${name}`}
                  className="rounded-md p-1 text-plum-muted hover:bg-lilac-soft/60 hover:text-red-700 disabled:opacity-50">
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </li>
          );
        })}
      </ol>
      {editable && (
        <Button type="button" size="sm" variant="secondary" onClick={() => change(count + 1)} disabled={busy || count >= MAX_ASSESSMENTS}>
          <Plus className="w-3.5 h-3.5" /> {busy ? 'Saving…' : 'Add assessment'}
        </Button>
      )}
      {canEdit && !closed && reviewBooked && <p className="text-xs text-plum-muted">The review is booked, so the assessment plan is fixed.</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}

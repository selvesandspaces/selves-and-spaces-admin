'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import { startNextStepAction } from '@/lib/actions/caseActions';

// Shown once a case's assessments are all done. No recommendation is recorded, so the coordinator decides.
export default function NextStepCard({ caseId }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function go(next) {
    setBusy(true);
    setError(null);
    const res = await startNextStepAction(caseId, { next });
    setBusy(false);
    if (res.ok) router.refresh();
    else {
      setError(res.error);
      router.refresh();
    }
  }

  return (
    <section className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-4" aria-labelledby="next-step-h">
      <h3 id="next-step-h" className="t-card-title">Assessment done: what next?</h3>
      <ul className="text-sm text-plum-muted space-y-1 list-disc pl-5">
        <li><strong>Start therapy</strong> moves the case to therapy. That step then needs payment before it can be booked.</li>
        <li><strong>Close the case</strong> if no further care is needed.</li>
      </ul>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex gap-2 flex-wrap">
        <Button onClick={() => go('therapy')} disabled={busy}>{busy ? 'Working…' : 'Start therapy'}</Button>
        <Button variant="secondary" onClick={() => go('none')} disabled={busy}>Close the case</Button>
      </div>
    </section>
  );
}

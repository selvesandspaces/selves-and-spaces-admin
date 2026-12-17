'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import { SelectField } from '@/components/ui/Field';
import { setAssessmentCoordinatorAction } from '@/lib/actions/caseActions';

// Who the case's assessment invoices are billed under (a consultant or the admin). Whoever handles each
// assessment is chosen when it is booked. `options` is [{id, name}]; null means the viewer can only read it.
export default function AssessmentCoordinatorCard({ caseId, currentId, currentName, options }) {
  const router = useRouter();
  const [value, setValue] = useState(currentId || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function save() {
    setBusy(true);
    setError(null);
    const res = await setAssessmentCoordinatorAction(caseId, value);
    setBusy(false);
    if (res.ok) router.refresh();
    else setError(res.error);
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-plum-muted">Assessments are billed under this person, whoever handles the session.</p>
      {options ? (
        <>
          <SelectField label="Assessment coordinator" id="assessment-coordinator" value={value} placeholder="Choose a consultant"
            onChange={(e) => setValue(e.target.value)} options={options.map((o) => ({ value: o.id, label: o.name }))} disabled={busy} />
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <Button onClick={save} disabled={busy || !value || value === currentId}>{busy ? 'Saving…' : 'Save'}</Button>
        </>
      ) : (
        <p className="text-ink">{currentName || <span className="text-plum-muted">Not chosen yet.</span>}</p>
      )}
    </div>
  );
}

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
  const [editing, setEditing] = useState(false);

  async function save() {
    setBusy(true);
    setError(null);
    const res = await setAssessmentCoordinatorAction(caseId, value);
    setBusy(false);
    if (res.ok) {
      setEditing(false);
      router.refresh();
    }
    else setError(res.error);
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-plum-muted">Assessments are billed under this person, whoever handles the session.</p>
      {options && (editing || !currentId) ? (
        <>
          <SelectField label="Assessment coordinator" id="assessment-coordinator" value={value} placeholder="Choose a consultant"
            onChange={(e) => setValue(e.target.value)} options={options.map((o) => ({ value: o.id, label: o.name }))} disabled={busy} />
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <div className="flex gap-2">
            <Button onClick={save} disabled={busy || !value || value === currentId}>{busy ? 'Saving…' : 'Save'}</Button>
            {currentId && (
              <Button variant="ghost" onClick={() => { setValue(currentId); setError(null); setEditing(false); }} disabled={busy}>Cancel</Button>
            )}
          </div>
        </>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <p className="text-ink font-medium">{currentName || <span className="text-plum-muted font-normal">Not chosen yet.</span>}</p>
          {options && (
            <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>Change</Button>
          )}
        </div>
      )}
    </div>
  );
}

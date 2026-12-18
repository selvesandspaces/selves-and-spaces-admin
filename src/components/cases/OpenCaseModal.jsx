'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import { SelectField, TextareaField } from '@/components/ui/Field';
import { openCaseAction } from '@/lib/actions/caseActions';
import { PATHWAY_LABELS } from '@/lib/api/enums';

const ALL_OPTIONS = Object.entries(PATHWAY_LABELS).map(([value, label]) => ({ value, label }));

// Triage decision. `target` is { leadId } or { contactId }. Goes to the new case on success.
export default function OpenCaseModal({ open, onClose, title, target, children, pathways = null }) {
  const OPTIONS = pathways ? ALL_OPTIONS.filter((o) => pathways.includes(o.value)) : ALL_OPTIONS;
  const only = OPTIONS.length === 1 ? OPTIONS[0] : null; // a single choice is shown as fixed, not as a dropdown
  const router = useRouter();
  const [pathway, setPathway] = useState(only?.value ?? '');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit(e) {
    e.preventDefault();
    if (!pathway) {
      setError('Choose a pathway.');
      return;
    }
    setBusy(true);
    setError(null);
    const res = await openCaseAction({ ...target, pathway, triageNotes: notes });
    if (res.ok) {
      router.push(`/cases/${res.data.id}`);
      return;
    }
    setBusy(false);
    setError(res.error);
  }

  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      title={title}
      footer={
        <>
          <Button variant="ghost" type="button" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="open-case-form" disabled={busy}>{busy ? 'Opening…' : 'Open case'}</Button>
        </>
      }
    >
      <form id="open-case-form" onSubmit={submit} className="space-y-4">
        {children && <p className="text-sm text-plum-muted">{children}</p>}
        {only ? (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-plum-muted mb-1">Pathway</p>
            <p className="text-ink font-medium">{only.label}</p>
          </div>
        ) : (
          <SelectField label="Pathway" id="case-pathway" value={pathway} required
            onChange={(e) => setPathway(e.target.value)} placeholder="Choose a pathway" options={OPTIONS} />
        )}
        <TextareaField label="Triage notes (optional)" id="case-triage-notes" value={notes}
          onChange={(e) => setNotes(e.target.value)} rows={4} />
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </form>
    </Modal>
  );
}

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { TextareaField } from '@/components/ui/Field';
import { closeCaseAction } from '@/lib/actions/caseActions';

// Ends a case with a reason. The API cancels any booked appointments, which frees their calendar slots.
export default function CloseCase({ caseId, hasBooking }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function close() {
    if (!reason.trim()) return setError('Give a reason for closing the case.');
    setBusy(true);
    setError(null);
    const res = await closeCaseAction(caseId, reason);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      if (res.status === 409) router.refresh(); // already closed: show the real state
      return;
    }
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => { setError(null); setOpen(true); }}>Close case</Button>
      <ConfirmDialog open={open} title="Close this case?" confirmLabel="Close case" danger busy={busy} error={error}
        onConfirm={close} onCancel={() => setOpen(false)}>
        <p>{hasBooking ? 'Its booked appointments are cancelled and their slots freed. ' : ''}A closed case can&apos;t be reopened; a new case can be opened for the client.</p>
        <div className="mt-3">
          <TextareaField label="Reason" id="close-reason" value={reason} maxLength={1000} onChange={(e) => setReason(e.target.value)} />
        </div>
      </ConfirmDialog>
    </>
  );
}

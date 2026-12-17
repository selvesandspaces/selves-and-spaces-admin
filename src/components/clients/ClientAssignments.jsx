'use client';

import { useState } from 'react';
import { Pencil } from 'lucide-react';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { SelectField } from '@/components/ui/Field';
import { formatDate } from '@/lib/utils';
import { assignTherapistAction, endAssignmentAction } from '@/lib/actions/clientActions';

// `therapists` is null when the viewer can't manage assignments (therapists see only their own).
// `step` ('consultation' | 'therapy' | 'assessment') says what the picked person is for; `therapists` already
// holds only people who may take it.
const ROLE_NAMES = { admin: 'Admin', consultant: 'Consultant', specialist: 'Specialist', fellow: 'Fellow' };

export default function ClientAssignments({ contactId, assignments, therapists, currentUserId, step }) {
  const noun = step === 'consultation' ? 'consultant' : 'therapist';
  const [therapistId, setTherapistId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [ending, setEnding] = useState(null);
  const [editing, setEditing] = useState(false);

  const canManage = !!therapists;
  const nameOf = (id) =>
    id === currentUserId ? 'You' : therapists?.find((t) => t.id === id)?.name ?? (step === 'consultation' ? 'Consultant' : 'Therapist');
  const active = assignments.filter((a) => a.status === 'active');
  const ended = assignments.filter((a) => a.status === 'ended');
  // With a therapist assigned the picker stays hidden until the pencil is clicked.
  const showPicker = canManage && (active.length === 0 || editing);
  const available = (therapists ?? []).filter((t) => !active.some((a) => a.therapistId === t.id));

  async function assign() {
    setBusy(true);
    setError(null);
    const res = await assignTherapistAction(contactId, therapistId, null);
    setBusy(false);
    if (res.ok) { setTherapistId(''); setEditing(false); }
    else setError(res.error);
  }

  async function end() {
    setBusy(true);
    setError(null);
    const res = await endAssignmentAction(ending.id);
    setBusy(false);
    if (res.ok) setEnding(null);
    else setError(res.error);
  }

  return (
    <div className="space-y-4">
      {active.length === 0 ? (
        <p className="text-sm text-plum-muted italic">No {noun} assigned.</p>
      ) : (
        <ul className="space-y-2">
          {active.map((a, i) => (
            <li key={a.id} className="flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-ink">{nameOf(a.therapistId)}</p>
                <p className="text-sm text-plum-muted">Since {formatDate(a.startedAt)}</p>
              </div>
              {canManage && editing && (
                <Button size="sm" variant="ghost" onClick={() => { setError(null); setEnding(a); }}>End</Button>
              )}
              {canManage && !editing && i === 0 && (
                <button type="button" onClick={() => { setError(null); setTherapistId(''); setEditing(true); }}
                  aria-label="Edit therapist assignment" title="Edit"
                  className="shrink-0 p-2.5 rounded-lg border border-lilac/50 text-plum-muted hover:text-ink hover:bg-lilac-soft/60 transition-colors cursor-pointer">
                  <Pencil className="w-4 h-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {canManage && editing && active.length > 0 && (
        <Button size="sm" variant="ghost" onClick={() => { setError(null); setTherapistId(''); setEditing(false); }}>Done</Button>
      )}

      {showPicker && (
        <div className="pt-3 border-t border-lilac/20 space-y-3">
          <SelectField label={active.length ? `Assign another ${noun}` : `Assign a ${noun}`} id="assign-therapist" value={therapistId}
            onChange={(e) => setTherapistId(e.target.value)} placeholder={`Choose a ${noun}`}
            hint={step === 'consultation' ? 'Consultations can only be taken by the admin or a consultant.' : undefined}
            options={available.map((t) => ({ value: t.id, label: `${t.name}${ROLE_NAMES[t.role] ? ` · ${ROLE_NAMES[t.role]}` : ''} (${t.activeClients} active)` }))} />
          <Button size="sm" onClick={assign} disabled={!therapistId || busy}>
            {busy && !ending ? 'Assigning…' : 'Assign'}
          </Button>
          {error && !ending && <p role="alert" className="text-xs text-red-700">{error}</p>}
        </div>
      )}

      {ended.length > 0 && (
        <details className="pt-3 border-t border-lilac/20">
          <summary className="text-xs font-semibold text-plum-muted uppercase tracking-wider cursor-pointer">
            Past assignments ({ended.length})
          </summary>
          <ul className="mt-2 space-y-1.5">
            {ended.map((a) => (
              <li key={a.id} className="flex items-center justify-between text-sm">
                <span className="text-ink">{nameOf(a.therapistId)}</span>
                <span className="text-xs text-plum-muted flex items-center gap-2">
                  {formatDate(a.startedAt)} – {formatDate(a.endedAt)} <Badge status="inactive" />
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <ConfirmDialog
        open={!!ending}
        title={`End ${ending ? nameOf(ending.therapistId) : ''}'s assignment?`}
        confirmLabel="End assignment"
        danger
        busy={busy}
        error={error}
        onConfirm={end}
        onCancel={() => { setEnding(null); setError(null); }}
      >
        The therapist will no longer see this client. The assignment stays in the history.
      </ConfirmDialog>
    </div>
  );
}

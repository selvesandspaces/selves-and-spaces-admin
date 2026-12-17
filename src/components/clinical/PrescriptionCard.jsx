'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, Pill, Pencil, Plus, Trash2 } from 'lucide-react';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Modal from '@/components/ui/Modal';
import Field, { SelectField, TextareaField } from '@/components/ui/Field';
import {
  createPrescriptionAction, updatePrescriptionAction, deletePrescriptionAction,
} from '@/lib/actions/prescriptionActions';
import {
  FOOD_TIMING_LABELS, FOOD_TIMING_OPTIONS, FREQUENCY_RE, blankItem, describeFrequency,
} from '@/lib/prescriptions';
import { formatDateTime } from '@/lib/utils';

const MAX_ITEMS = 30;

function toForm(p) {
  return {
    notes: p?.notes ?? '',
    items: p
      ? p.items.map((i) => ({
        medicine_name: i.medicine_name, dosage: i.dosage ?? '', frequency: i.frequency, duration_days: String(i.duration_days),
        food_timing: i.food_timing ?? '', instructions: i.instructions ?? '',
      }))
      : [blankItem()],
  };
}

// One dialog for a new prescription (p = null) or an edit. Medicines are added and removed as rows.
function PrescriptionDialog({ open, onClose, consultationId, prescription }) {
  const router = useRouter();
  const [form, setForm] = useState(() => toForm(prescription));
  const [errors, setErrors] = useState([]); // per row
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const isEdit = !!prescription;

  const setItem = (i, key) => (e) => setForm((f) => ({ ...f, items: f.items.map((it, n) => (n === i ? { ...it, [key]: e.target.value } : it)) }));
  const addRow = () => setForm((f) => (f.items.length >= MAX_ITEMS ? f : { ...f, items: [...f.items, blankItem()] }));
  const removeRow = (i) => setForm((f) => ({ ...f, items: f.items.filter((_, n) => n !== i) }));

  async function save(e) {
    e.preventDefault();
    const found = form.items.map((it) => {
      const row = {};
      if (!it.medicine_name.trim()) row.medicine_name = 'Enter the medicine name.';
      if (!FREQUENCY_RE.test(it.frequency.trim())) row.frequency = 'Use the 1-0-0-1 format (morning-noon-evening-night).';
      const days = Number(it.duration_days);
      if (!Number.isInteger(days) || days < 1 || days > 365) row.duration_days = 'Enter 1 to 365 days.';
      return row;
    });
    setErrors(found);
    if (found.some((r) => Object.keys(r).length)) return;

    const items = form.items.map((it) => ({
      medicine_name: it.medicine_name.trim(),
      frequency: it.frequency.trim(),
      duration_days: Number(it.duration_days),
      ...(it.dosage.trim() && { dosage: it.dosage.trim() }),
      ...(it.food_timing && { food_timing: it.food_timing }),
      ...(it.instructions.trim() && { instructions: it.instructions.trim() }),
    }));
    const notes = form.notes.trim() || undefined;
    setBusy(true);
    setError(null);
    const res = isEdit
      ? await updatePrescriptionAction(prescription.id, { items, notes: form.notes.trim() || null })
      : await createPrescriptionAction(consultationId, { items, ...(notes && { notes }) });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <Modal open={open} onClose={() => !busy && onClose()} size="lg" title={isEdit ? 'Edit prescription' : 'New prescription'}
      footer={(
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="prescription-form" disabled={busy}>{busy ? 'Saving…' : isEdit ? 'Save changes' : 'Save prescription'}</Button>
        </>
      )}>
      <form id="prescription-form" onSubmit={save} className="space-y-5" noValidate>
        {form.items.map((it, i) => {
          const row = errors[i] ?? {};
          const hint = describeFrequency(it.frequency.trim());
          return (
            <fieldset key={i} className="rounded-xl border border-lilac/40 bg-white p-4 space-y-3">
              <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-plum-muted">Medicine {i + 1}</legend>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <Field label="Medicine name *" id={`rx-${i}-name`} value={it.medicine_name} onChange={setItem(i, 'medicine_name')} error={row.medicine_name} maxLength={200} />
                <Field label="Strength" id={`rx-${i}-dosage`} value={it.dosage} onChange={setItem(i, 'dosage')} placeholder="e.g. 50 mg" maxLength={100} />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <Field label="When to take *" id={`rx-${i}-freq`} value={it.frequency} onChange={setItem(i, 'frequency')} error={row.frequency}
                    placeholder="1-0-0-1" inputMode="text" maxLength={12} hint={hint || 'Morning-noon-evening-night'} />
                </div>
                <Field label="Days *" id={`rx-${i}-days`} value={it.duration_days} onChange={setItem(i, 'duration_days')} error={row.duration_days}
                  inputMode="numeric" placeholder="e.g. 14" />
                <SelectField label="Food" id={`rx-${i}-food`} value={it.food_timing} onChange={setItem(i, 'food_timing')} options={FOOD_TIMING_OPTIONS} placeholder="Not specified" />
              </div>
              <Field label="Instructions" id={`rx-${i}-ins`} value={it.instructions} onChange={setItem(i, 'instructions')} maxLength={1000} />
              {form.items.length > 1 && (
                <div className="flex justify-end">
                  <Button type="button" size="sm" variant="ghost" onClick={() => removeRow(i)} aria-label={`Remove medicine ${i + 1}`}>
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </Button>
                </div>
              )}
            </fieldset>
          );
        })}
        <Button type="button" variant="secondary" onClick={addRow} disabled={form.items.length >= MAX_ITEMS}><Plus className="w-4 h-4" /> Add medicine</Button>
        <TextareaField label="Notes" id="rx-notes" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} maxLength={5000} />
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </form>
    </Modal>
  );
}

// The consultation's prescriptions. Shown only to the admin and consultants (the page decides); a specialist or fellow
// never receives this data. Only the prescriber (or the admin) edits or deletes one.
export default function PrescriptionCard({ consultationId, prescriptions, userId, isAdmin, canAdd }) {
  const router = useRouter();
  const [editing, setEditing] = useState(undefined); // undefined = closed, null = new, prescription = edit
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function remove() {
    setBusy(true);
    setError(null);
    const res = await deletePrescriptionAction(removing.id);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setRemoving(null);
    router.refresh();
  }

  return (
    <section className="bg-white rounded-xl border border-lilac/30 p-6 space-y-4" aria-label="Prescriptions">
      <div className="flex items-center justify-between gap-2">
        <h2 className="t-card-title flex items-center gap-2"><Pill className="w-4 h-4 text-plum" aria-hidden="true" /> Prescription</h2>
        {canAdd && <Button size="sm" onClick={() => setEditing(null)}><Plus className="w-4 h-4" /> New prescription</Button>}
      </div>
      {prescriptions.length === 0 && <p className="text-sm text-plum-muted italic">No prescription written for this consultation.</p>}
      {prescriptions.map((p) => {
        const mine = isAdmin || p.prescribed_by === userId;
        return (
          <article key={p.id} className="rounded-xl border border-lilac/30">
            <header className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-lilac/30">
              <p className="text-sm text-plum-muted">
                {formatDateTime(p.created_at)}{p.prescribed_by === userId ? ' · by you' : ''}
              </p>
              <div className="flex gap-1">
                <a href={`/prescriptions/${p.id}/pdf`} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-plum hover:bg-brand/10">
                  <Download className="w-3.5 h-3.5" aria-hidden="true" /> PDF
                </a>
                {mine && (
                  <>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(p)}><Pencil className="w-3.5 h-3.5" /> Edit</Button>
                  <Button size="sm" variant="ghost" onClick={() => { setError(null); setRemoving(p); }}><Trash2 className="w-3.5 h-3.5" /> Delete</Button>
                  </>
                )}
              </div>
            </header>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[520px]">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-plum-muted border-b border-lilac/30">
                    <th className="px-4 py-2 font-semibold">Medicine</th>
                    <th className="px-4 py-2 font-semibold">When</th>
                    <th className="px-4 py-2 font-semibold">Days</th>
                    <th className="px-4 py-2 font-semibold">Food</th>
                  </tr>
                </thead>
                <tbody>
                  {p.items.map((i) => (
                    <tr key={i.id} className="border-b border-lilac/20 last:border-0 align-top">
                      <td className="px-4 py-2.5 text-ink">
                        <span className="font-medium">{i.medicine_name}</span>{i.dosage && <span className="text-plum-muted"> · {i.dosage}</span>}
                        {i.instructions && <p className="text-xs text-plum-muted mt-0.5">{i.instructions}</p>}
                      </td>
                      <td className="px-4 py-2.5 text-ink">
                        <span className="font-mono">{i.frequency}</span>
                        <p className="text-xs text-plum-muted">{describeFrequency(i.frequency)}</p>
                      </td>
                      <td className="px-4 py-2.5 text-ink">{i.duration_days}</td>
                      <td className="px-4 py-2.5 text-ink">{FOOD_TIMING_LABELS[i.food_timing] ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {p.notes && <p className="px-4 py-3 text-sm text-ink whitespace-pre-line border-t border-lilac/30">{p.notes}</p>}
          </article>
        );
      })}
      {editing !== undefined && (
        <PrescriptionDialog key={editing?.id ?? 'new'} open onClose={() => setEditing(undefined)} consultationId={consultationId} prescription={editing} />
      )}
      <ConfirmDialog open={!!removing} title="Delete this prescription?" confirmLabel="Delete" danger busy={busy} error={error}
        onConfirm={remove} onCancel={() => setRemoving(null)}>
        The whole prescription and its medicines are removed. This can&apos;t be undone.
      </ConfirmDialog>
    </section>
  );
}

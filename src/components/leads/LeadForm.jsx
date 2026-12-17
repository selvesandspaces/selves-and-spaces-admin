'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import Field, { SelectField, TextareaField } from '@/components/ui/Field';
import { createLeadAction, updateLeadAction } from '@/lib/actions/leadActions';
import { buildChanges } from '@/lib/formDiff';
import { API_FIELDS, COMMUNICATION, STATUSES, sourceOptionsFor, validateLead } from './leadFields';

const EMPTY = {
  name: '', email: '', phone: '', source: '', serviceInterest: '', enquiry: '', preferredTime: '',
  preferredCommunication: '', notes: '', assignedManagerId: '', status: 'new', disqualificationReason: '',
};
// New leads are assigned to the logged-in user (`me`); the assignment is shown read-only.
// `managerName` is the saved manager's display name when editing.
export default function LeadForm({ lead, managerName, me }) {
  const router = useRouter();
  const isEdit = !!lead;
  const converted = lead?.status === 'converted';
  const base = lead ? { ...EMPTY, ...lead } : { ...EMPTY, assignedManagerId: me.id };
  const [form, setForm] = useState(() => ({ ...base }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState(null);

  const set = (field) => (e) => {
    setForm((p) => ({ ...p, [field]: e.target.value }));
    setErrors((p) => ({ ...p, [field]: undefined }));
  };
  const sourceOptions = sourceOptionsFor(base.source);

  const validate = () => validateLead(form, isEdit ? base : null, Object.keys(API_FIELDS).filter((f) => f !== 'assignedManagerId'));

  async function handleSubmit(ev) {
    ev.preventDefault();
    setServerError(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const skip = [
      ...(isEdit && !converted ? [] : ['status']), // new leads start as "new"; converted ones are locked
      ...(form.status === 'disqualified' ? [] : ['disqualificationReason']),
    ];
    const payload = buildChanges(API_FIELDS, form, isEdit ? base : null, skip);
    if (Object.keys(payload).length === 0) {
      setServerError('Nothing has changed.');
      return;
    }

    setSaving(true);
    const res = isEdit ? await updateLeadAction(lead.id, payload) : await createLeadAction(payload);
    setSaving(false);
    if (!res.ok) {
      setServerError(res.error);
      return;
    }
    router.push(`/leads/${res.data.id}`);
    router.refresh();
  }

  const full = 'md:col-span-2';
  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <Section title="Contact">
        <div className={full}>
          <Field label="Full name *" id="name" value={form.name} onChange={set('name')} error={errors.name} maxLength={200} />
        </div>
        <Field label="Email" id="email" type="email" value={form.email} onChange={set('email')} error={errors.email} />
        <Field label="Phone" id="phone" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} placeholder="+91 98765 43210" />
        <SelectField label="Preferred communication" id="preferredCommunication" value={form.preferredCommunication}
          onChange={set('preferredCommunication')} options={COMMUNICATION} placeholder="No preference" error={errors.preferredCommunication} />
        <Field label="Preferred time" id="preferredTime" value={form.preferredTime} onChange={set('preferredTime')} error={errors.preferredTime} placeholder="e.g. weekday evenings" />
      </Section>

      <Section title="Enquiry">
        <SelectField label="Source" id="source" value={form.source} onChange={set('source')}
          options={sourceOptions} placeholder="Select source" error={errors.source} />
        <Field label="Service of interest" id="serviceInterest" value={form.serviceInterest} onChange={set('serviceInterest')} error={errors.serviceInterest} />
        <div className={full}>
          <TextareaField label="Enquiry message" id="enquiry" rows={4} value={form.enquiry} onChange={set('enquiry')} error={errors.enquiry} />
        </div>
        <div className={full}>
          <TextareaField label="Notes" id="notes" rows={3} value={form.notes} onChange={set('notes')} error={errors.notes} />
        </div>
      </Section>

      <Section title="Qualification">
        {isEdit && !converted ? (
          <SelectField label="Status" id="status" value={form.status} onChange={set('status')} options={STATUSES} />
        ) : !isEdit ? (
          <ReadOnly label="Status" value="Needs to be contacted" />
        ) : null}
        <ReadOnly label="Assigned coordinator" value={isEdit ? managerName || 'Unassigned' : `${me.name || 'You'} (you)`} />
        {form.status === 'disqualified' && (
          <div className={full}>
            <TextareaField label="Reason for disqualifying *" id="disqualificationReason" rows={2}
              value={form.disqualificationReason} onChange={set('disqualificationReason')} error={errors.disqualificationReason} />
          </div>
        )}
      </Section>

      {isEdit && <p className="text-xs text-plum-muted">Saved details can be changed but not removed.</p>}
      {serverError && (
        <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{serverError}</p>
      )}

      <div className="flex gap-3">
        <Link href={isEdit ? `/leads/${lead.id}` : '/leads'}>
          <Button type="button" variant="ghost">Cancel</Button>
        </Link>
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add lead'}
        </Button>
      </div>
    </form>
  );
}

function Section({ title, children }) {
  return (
    <section className="bg-white rounded-xl border border-lilac/30 p-6 space-y-4">
      <h3 className="t-card-title">{title}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{children}</div>
    </section>
  );
}

function ReadOnly({ label, value }) {
  return (
    <div>
      <p className="block text-xs font-semibold text-ink/70 uppercase tracking-wider mb-1.5">{label}</p>
      <p className="px-4 py-2.5 text-sm bg-lilac-soft/40 border border-lilac/40 rounded-lg text-ink">{value}</p>
    </div>
  );
}

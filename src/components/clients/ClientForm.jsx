'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import Field, { SelectField, TextareaField } from '@/components/ui/Field';
import { createClientAction, updateClientAction } from '@/lib/actions/clientActions';
import { buildChanges } from '@/lib/formDiff';

// Same patterns the API enforces on ContactCreate/ContactUpdate.
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PHONE_RE = /^\+?[0-9][0-9 \-]{5,18}[0-9]$/;

const CASELOADS = [
  { value: 'adult', label: 'Adult' },
  { value: 'adolescent', label: 'Adolescent' },
  { value: 'group', label: 'Group' },
  { value: 'individual', label: 'Individual' },
];
const STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'on_hold', label: 'On hold' },
  { value: 'discharged', label: 'Discharged' },
];

const EMPTY = {
  name: '', email: '', phone: '', dateOfBirth: '', address: '', status: 'active', caseloadType: '',
  backupName: '', backupPhone: '', backupRelationship: '', presentingConcerns: '', referredToId: '',
  assessmentProvided: false, clinicianRecommendations: '',
};

// UI field -> API field. Only changed, non-empty values are sent: the API ignores nulls, so a saved
// value can be changed but not removed.
const API_FIELDS = {
  name: 'full_name', email: 'email', phone: 'phone', dateOfBirth: 'date_of_birth', address: 'address',
  status: 'status', caseloadType: 'caseload_type', backupName: 'backup_contact_name',
  backupPhone: 'backup_contact_phone', backupRelationship: 'backup_contact_relationship',
  presentingConcerns: 'presenting_concerns', referredToId: 'referred_to_id',
  assessmentProvided: 'assessment_recommendations_provided',
  clinicianRecommendations: 'clinician_recommendations',
};
const LIMITS = {
  name: 200, address: 1000, backupName: 200, backupRelationship: 100,
  presentingConcerns: 5000, clinicianRecommendations: 10000,
};

export default function ClientForm({ client, therapists, canClinical }) {
  const router = useRouter();
  const isEdit = !!client;
  const base = client ? { ...EMPTY, ...client } : EMPTY;
  const [form, setForm] = useState(() => ({ ...base }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState(null);

  const set = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((p) => ({ ...p, [field]: value }));
    setErrors((p) => ({ ...p, [field]: undefined }));
  };
  const v = (f) => String(form[f] ?? '').trim();

  function validate() {
    const e = {};
    if (!v('name')) e.name = 'Name is required.';
    for (const [f, max] of Object.entries(LIMITS)) if (v(f).length > max) e[f] = `Use ${max.toLocaleString()} characters or fewer.`;
    if (v('email') && !EMAIL_RE.test(v('email'))) e.email = 'Enter a valid email address.';
    for (const f of ['phone', 'backupPhone'])
      if (v(f) && !PHONE_RE.test(v(f))) e[f] = 'Enter a valid phone number, e.g. +91 98765 43210.';
    if (v('dateOfBirth') && new Date(v('dateOfBirth')) > new Date()) e.dateOfBirth = 'Date of birth can’t be in the future.';
    if (isEdit) {
      for (const f of Object.keys(API_FIELDS)) {
        if (typeof form[f] === 'string' && !v(f) && String(base[f] ?? '').trim() && f !== 'name')
          e[f] = 'Saved details can be changed but not removed.';
      }
    }
    return e;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    setServerError(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    // New contacts start active, and managers can't write clinical fields.
    const skip = [...(isEdit ? [] : ['status']), ...(canClinical ? [] : ['clinicianRecommendations'])];
    const payload = buildChanges(API_FIELDS, form, isEdit ? base : null, skip);
    if (Object.keys(payload).length === 0) {
      setServerError('Nothing has changed.');
      return;
    }

    setSaving(true);
    const res = isEdit ? await updateClientAction(client.id, payload) : await createClientAction(payload);
    setSaving(false);
    if (!res.ok) {
      setServerError(res.error);
      return;
    }
    router.push(`/clients/${res.data.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <Section title="Personal details">
        <Field label="Full name *" id="name" value={form.name} onChange={set('name')} error={errors.name} maxLength={200} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Email" id="email" type="email" value={form.email} onChange={set('email')} error={errors.email} />
          <Field label="Phone" id="phone" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} placeholder="+91 98765 43210" />
          <Field label="Date of birth" id="dateOfBirth" type="date" value={form.dateOfBirth} onChange={set('dateOfBirth')} error={errors.dateOfBirth} />
          <SelectField label="Caseload" id="caseloadType" value={form.caseloadType} onChange={set('caseloadType')}
            options={CASELOADS} placeholder="Not set" error={errors.caseloadType} />
        </div>
        <TextareaField label="Address" id="address" rows={2} value={form.address} onChange={set('address')} error={errors.address} />
        {isEdit && (
          <SelectField label="Status" id="status" value={form.status} onChange={set('status')} options={STATUSES} />
        )}
      </Section>

      <Section title="Backup contact">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Name" id="backupName" value={form.backupName} onChange={set('backupName')} error={errors.backupName} />
          <Field label="Phone" id="backupPhone" type="tel" value={form.backupPhone} onChange={set('backupPhone')} error={errors.backupPhone} />
          <Field label="Relationship" id="backupRelationship" value={form.backupRelationship} onChange={set('backupRelationship')} error={errors.backupRelationship} />
        </div>
      </Section>

      <Section title="Care">
        <TextareaField label="Presenting concerns" id="presentingConcerns" rows={4} value={form.presentingConcerns}
          onChange={set('presentingConcerns')} error={errors.presentingConcerns} />
        {therapists && (
          <SelectField label="Referred to" id="referredToId" value={form.referredToId} onChange={set('referredToId')}
            options={therapists.map((t) => ({ value: t.id, label: t.name }))} placeholder="Not referred" error={errors.referredToId} />
        )}
        <label className="flex items-center gap-2 text-sm text-ink cursor-pointer w-fit">
          <input type="checkbox" checked={form.assessmentProvided} onChange={set('assessmentProvided')} className="accent-plum" />
          Assessment recommendations provided
        </label>
        {canClinical && (
          <TextareaField label="Clinician recommendations" id="clinicianRecommendations" rows={5}
            value={form.clinicianRecommendations} onChange={set('clinicianRecommendations')}
            error={errors.clinicianRecommendations} hint="Clinical notes: visible to admin and therapists only." />
        )}
      </Section>

      {isEdit && <p className="text-xs text-plum-muted">Saved details can be changed but not removed.</p>}

      {serverError && (
        <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{serverError}</p>
      )}

      <div className="flex gap-3">
        <Link href={isEdit ? `/clients/${client.id}` : '/clients'}>
          <Button type="button" variant="ghost">Cancel</Button>
        </Link>
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add client'}
        </Button>
      </div>
    </form>
  );
}

function Section({ title, children }) {
  return (
    <section className="bg-white rounded-xl border border-lilac/30 p-6 space-y-4">
      <h3 className="t-card-title">{title}</h3>
      {children}
    </section>
  );
}

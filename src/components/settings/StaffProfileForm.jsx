'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import Field, { SelectField, TextareaField } from '@/components/ui/Field';
import { updateMyStaffProfileAction, updateStaffAction } from '@/lib/actions/staffActions';

const PHONE_RE = /^\+?[0-9][0-9 \-]{5,18}[0-9]$/;

// UI field -> API field. Limits mirror _ProfileFields/StaffUpdate in the API.
const TEXT = {
  preferredName: ['preferred_name', 100], emergencyName: ['emergency_contact_name', 200],
  emergencyRelationship: ['emergency_contact_relationship', 100], specialty: ['specialty', 200],
  qualification: ['qualification', 200], licenseNumber: ['license_number', 100],
};
const PHONES = { personalPhone: 'personal_phone', workPhone: 'work_phone', emergencyPhone: 'emergency_contact_phone' };

const toForm = (s) => ({
  preferredName: s.preferredName, personalPhone: s.personalPhone, workPhone: s.workPhone,
  emergencyName: s.emergencyName, emergencyPhone: s.emergencyPhone, emergencyRelationship: s.emergencyRelationship,
  specialty: s.specialty, qualification: s.qualification, licenseNumber: s.licenseNumber,
  yearsOfExperience: String(s.yearsOfExperience ?? ''), languages: (s.languages ?? []).join(', '),
  supervisorId: s.supervisorId, notes: s.notes,
});

const parseLanguages = (text) => text.split(',').map((l) => l.trim()).filter(Boolean);

// mode 'self': the signed-in staff member's own profile. mode 'admin': the admin editing someone
// else, which also exposes supervisor and internal notes. supervisors: [{value,label}] (admin only).
export default function StaffProfileForm({ staff, mode = 'self', supervisors }) {
  const router = useRouter();
  const [base, setBase] = useState(() => toForm(staff));
  const [form, setForm] = useState(() => toForm(staff));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [saved, setSaved] = useState(false);
  const admin = mode === 'admin';

  const set = (f) => (e) => {
    setForm((p) => ({ ...p, [f]: e.target.value }));
    setErrors((p) => ({ ...p, [f]: undefined }));
    setSaved(false);
  };
  const v = (f) => String(form[f] ?? '').trim();

  function validate() {
    const e = {};
    for (const [f, [, max]] of Object.entries(TEXT)) if (v(f).length > max) e[f] = `Use ${max} characters or fewer.`;
    for (const f of Object.keys(PHONES)) if (v(f) && !PHONE_RE.test(v(f))) e[f] = 'Enter a valid phone number, e.g. +91 98765 43210.';
    if (v('yearsOfExperience') && !(Number.isInteger(Number(v('yearsOfExperience'))) && Number(v('yearsOfExperience')) >= 0 && Number(v('yearsOfExperience')) <= 80))
      e.yearsOfExperience = 'Enter whole years between 0 and 80.';
    const langs = parseLanguages(form.languages);
    if (langs.length > 20 || langs.some((l) => l.length > 50)) e.languages = 'Up to 20 languages, each 50 characters or fewer.';
    if (admin && v('notes').length > 5000) e.notes = 'Use 5,000 characters or fewer.';
    return e;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    setServerError(null);
    setSaved(false);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    // Staff endpoints accept null, so clearing a field sends null.
    const changes = {};
    const consider = (f, apiField, value) => {
      if (JSON.stringify(value) !== JSON.stringify(f === 'languages' ? parseLanguages(base.languages) : f === 'yearsOfExperience' ? (base.yearsOfExperience.trim() === '' ? null : Number(base.yearsOfExperience)) : (String(base[f] ?? '').trim() || null)))
        changes[apiField] = value;
    };
    for (const [f, [apiField]] of Object.entries(TEXT)) consider(f, apiField, v(f) || null);
    for (const [f, apiField] of Object.entries(PHONES)) consider(f, apiField, v(f) || null);
    consider('yearsOfExperience', 'years_of_experience', v('yearsOfExperience') === '' ? null : Number(v('yearsOfExperience')));
    consider('languages', 'languages', parseLanguages(form.languages));
    if (admin) {
      consider('supervisorId', 'supervisor_id', v('supervisorId') || null);
      consider('notes', 'notes', v('notes') || null);
    }
    if (Object.keys(changes).length === 0) {
      setServerError('Nothing has changed.');
      return;
    }

    setSaving(true);
    const res = admin ? await updateStaffAction(staff.id, changes) : await updateMyStaffProfileAction(changes);
    setSaving(false);
    if (!res.ok) {
      setServerError(res.error);
      return;
    }
    setBase(form);
    setSaved(true);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <Section title="Professional profile">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Preferred name" id="preferredName" value={form.preferredName} onChange={set('preferredName')} error={errors.preferredName} />
          <Field label="Specialty" id="specialty" value={form.specialty} onChange={set('specialty')} error={errors.specialty} />
          <Field label="Qualification" id="qualification" value={form.qualification} onChange={set('qualification')} error={errors.qualification} />
          <Field label="Licence number" id="licenseNumber" value={form.licenseNumber} onChange={set('licenseNumber')} error={errors.licenseNumber} />
          <Field label="Years of experience" id="yearsOfExperience" type="number" min="0" max="80" value={form.yearsOfExperience}
            onChange={set('yearsOfExperience')} error={errors.yearsOfExperience} />
          <Field label="Languages" id="languages" value={form.languages} onChange={set('languages')} error={errors.languages} hint="Separate with commas" />
        </div>
      </Section>

      <Section title="Phone numbers">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Personal phone" id="personalPhone" type="tel" value={form.personalPhone} onChange={set('personalPhone')} error={errors.personalPhone} />
          <Field label="Work phone" id="workPhone" type="tel" value={form.workPhone} onChange={set('workPhone')} error={errors.workPhone} />
        </div>
      </Section>

      <Section title="Emergency contact">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Name" id="emergencyName" value={form.emergencyName} onChange={set('emergencyName')} error={errors.emergencyName} />
          <Field label="Phone" id="emergencyPhone" type="tel" value={form.emergencyPhone} onChange={set('emergencyPhone')} error={errors.emergencyPhone} />
          <Field label="Relationship" id="emergencyRelationship" value={form.emergencyRelationship} onChange={set('emergencyRelationship')} error={errors.emergencyRelationship} />
        </div>
      </Section>

      {admin && (
        <Section title="Administration">
          <SelectField label="Supervisor" id="supervisorId" value={form.supervisorId} onChange={set('supervisorId')}
            options={supervisors ?? []} placeholder="No supervisor" />
          <TextareaField label="Internal notes" id="notes" rows={4} value={form.notes} onChange={set('notes')} error={errors.notes}
            hint="Only the admin can see these." />
        </Section>
      )}

      {serverError && (
        <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{serverError}</p>
      )}
      {saved && <p role="status" className="text-sm text-success-ink bg-success-soft border border-success/30 rounded-lg px-3 py-2">Saved.</p>}

      <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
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

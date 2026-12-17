'use client';

import { useState } from 'react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Field, { SelectField } from '@/components/ui/Field';
import { inviteUserAction } from '@/lib/actions/userActions';

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PHONE_RE = /^\+?[0-9][0-9 \-]{5,18}[0-9]$/;
export const STAFF_ROLE_OPTIONS = [
  { value: 'coordinator', label: 'Selves and Spaces Coordinator' },
  { value: 'consultant', label: 'Consultant (consultations, assessments, therapy)' },
  { value: 'specialist', label: 'Specialist (therapy only)' },
  { value: 'fellow', label: 'Fellow (therapy only)' },
];

const EMPTY = { email: '', role: 'specialist', name: '', phone: '' };

export default function InviteStaffDialog({ open, onClose }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [sent, setSent] = useState(null); // { email, emailed }

  const set = (f) => (e) => {
    setForm((p) => ({ ...p, [f]: e.target.value }));
    setErrors((p) => ({ ...p, [f]: undefined }));
  };

  function close() {
    setForm(EMPTY);
    setErrors({});
    setServerError(null);
    setSent(null);
    onClose();
  }

  async function submit() {
    const e = {};
    if (!EMAIL_RE.test(form.email.trim())) e.email = 'Enter a valid email address.';
    if (form.name.trim().length > 200) e.name = 'Use 200 characters or fewer.';
    if (form.phone.trim() && !PHONE_RE.test(form.phone.trim())) e.phone = 'Enter a valid phone number.';
    setErrors(e);
    if (Object.keys(e).length) return;

    setBusy(true);
    setServerError(null);
    const res = await inviteUserAction({
      email: form.email.trim(),
      role: form.role,
      name: form.name.trim(),
      phone: form.phone.trim(),
    });
    setBusy(false);
    // An existing customer is promoted without an email: the API answers 200 with status 'active'.
    if (res.ok) setSent({ email: form.email.trim(), emailed: res.data.status === 'invited' });
    else setServerError(res.error);
  }

  // After sending, the same dialog confirms and closes.
  if (sent) {
    return (
      <ConfirmDialog
        open={open}
        title={sent.emailed ? 'Invitation sent' : 'Role updated'}
        confirmLabel="Done"
        cancelLabel="Close"
        onConfirm={close}
        onCancel={close}
      >
        {sent.emailed ? (
          <>
            An email with a sign-in link was sent to <span className="font-medium text-ink">{sent.email}</span>. They will
            appear in the list as <span className="font-medium text-ink">invited</span> until they accept.
          </>
        ) : (
          <>
            <span className="font-medium text-ink">{sent.email}</span> already has an account, so no email was sent. They
            now have the {STAFF_ROLE_OPTIONS.find((o) => o.value === form.role)?.label.split(' (')[0].toLowerCase()} role and can sign in with their existing password.
          </>
        )}
      </ConfirmDialog>
    );
  }

  return (
    <ConfirmDialog
      open={open}
      title="Invite staff"
      confirmLabel="Send invitation"
      busy={busy}
      error={serverError}
      onConfirm={submit}
      onCancel={close}
    >
      <p className="text-xs text-plum-muted mb-3">
        New people get an email to set a password. If the email belongs to an existing customer, they are given the role instead.
      </p>
      <div className="space-y-3 mt-1 text-left">
        <Field label="Email" id="invite-email" type="email" value={form.email} onChange={set('email')} error={errors.email} autoComplete="off" />
        <SelectField label="Role" id="invite-role" value={form.role} onChange={set('role')} options={STAFF_ROLE_OPTIONS} />
        <Field label="Name (optional)" id="invite-name" value={form.name} onChange={set('name')} error={errors.name} />
        <Field label="Phone (optional)" id="invite-phone" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} />
      </div>
    </ConfirmDialog>
  );
}

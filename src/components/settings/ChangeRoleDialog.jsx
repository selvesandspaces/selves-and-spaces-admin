'use client';

import { useState } from 'react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { SelectField } from '@/components/ui/Field';
import { changeUserRoleAction } from '@/lib/actions/userActions';
import { STAFF_ROLE_OPTIONS } from './InviteStaffDialog';

const CHANGEABLE_ROLES = STAFF_ROLE_OPTIONS.map((o) => o.value);

export default function ChangeRoleDialog({ user, onClose }) {
  const current = user?.roles.find((r) => CHANGEABLE_ROLES.includes(r)) ?? 'specialist';
  const [role, setRole] = useState(current);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function save() {
    setBusy(true);
    setError(null);
    const res = await changeUserRoleAction(user.id, role);
    setBusy(false);
    if (res.ok) onClose();
    else setError(res.error);
  }

  return (
    <ConfirmDialog
      open={!!user}
      title={`Change role for ${user?.name || user?.email || ''}`}
      confirmLabel="Change role"
      busy={busy}
      error={error}
      onConfirm={save}
      onCancel={onClose}
    >
      <p className="mb-3">Their access changes straight away. Customers and the admin can’t be changed here.</p>
      <SelectField label="Role" id="change-role" value={role} onChange={(e) => setRole(e.target.value)} options={STAFF_ROLE_OPTIONS} />
    </ConfirmDialog>
  );
}

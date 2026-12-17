'use client';

import { useState } from 'react';
import DataTable from '@/components/ui/DataTable';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import InviteStaffDialog from './InviteStaffDialog';
import ChangeRoleDialog from './ChangeRoleDialog';
import { setUserActiveAction } from '@/lib/actions/userActions';

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'coordinator', label: 'Coordinators' },
  { value: 'consultant', label: 'Consultants' },
  { value: 'specialist', label: 'Specialists' },
  { value: 'fellow', label: 'Fellows' },
  { value: 'admin', label: 'Admin' },
];
const CHANGEABLE = ['coordinator', 'consultant', 'specialist', 'fellow'];

// Everyone here holds a staff role (the API's /staff never returns customers). The admin account and
// your own can't be deactivated, and only managers and therapists can have their role changed.
// `statuses` maps id -> 'invited' | 'active' | 'deactivated' (from the API's `status`).
const statusOf = (s, statuses) => statuses[s.id] ?? (s.deactivated ? 'deactivated' : 'active');
export default function StaffTable({ staff, statuses = {}, currentUserId }) {
  const [inviting, setInviting] = useState(false);
  const [roleTarget, setRoleTarget] = useState(null);
  const [target, setTarget] = useState(null); // member awaiting (de)activation confirmation
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  function close() {
    setTarget(null);
    setError(null);
  }

  async function confirm() {
    setBusy(true);
    setError(null);
    const res = await setUserActiveAction(target.id, statusOf(target, statuses) === 'deactivated'); // flip it
    setBusy(false);
    if (res.ok) close(); // the action revalidates the page, so the row updates by itself
    else setError(res.error);
  }

  const activating = !!target && statusOf(target, statuses) === 'deactivated';

  const rows = staff.map((s) => {
    const status = statusOf(s, statuses);
    return {
      id: s.id,
      person: { name: s.name, email: s.specialty || s.email },
      role: s.role,
      status,
      activeClients: s.activeClients,
      referrals: s.referralsReceived,
      member: s,
    };
  });
  const columns = [
    { key: 'person', label: 'Staff', type: 'person', sortable: true },
    { key: 'role', label: 'Role', type: 'badge', sortable: true, hideBelow: 'sm' },
    { key: 'status', label: 'Status', type: 'badge', sortable: true },
    { key: 'activeClients', label: 'Active clients', sortable: true, hideBelow: 'md' },
    { key: 'referrals', label: 'Referrals', sortable: true, hideBelow: 'lg' },
    {
      key: 'actions', label: '', noExport: true, align: 'right',
      render: (row) => {
        const s = row.member;
        const locked = s.role === 'admin' || s.id === currentUserId; // the API refuses to deactivate these
        return (
          <div className="flex justify-end gap-1">
            {CHANGEABLE.includes(s.role) && !locked && (
              <Button size="sm" variant="ghost" onClick={() => setRoleTarget({ id: s.id, name: s.name, email: s.email, roles: [s.role] })}>
                Change role
              </Button>
            )}
            {/* Invited people get no (de)activate action; there is no "resend invite" endpoint yet. */}
            {!locked && row.status !== 'invited' && (
              <Button size="sm" variant={row.status === 'deactivated' ? 'outline' : 'ghost'} onClick={() => setTarget(s)}>
                {row.status === 'deactivated' ? 'Reactivate' : 'Deactivate'}
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <>
      <DataTable
        rows={rows}
        columns={columns}
        getHref="/settings/staff/{id}"
        searchKeys={['person', 'role']}
        views={{ key: 'role', options: FILTERS.filter((f) => f.value).map((f) => ({ value: f.value, label: f.label })) }}
        selectable={false}
        searchPlaceholder="Search staff…"
        exportName="staff"
        actions={<Button onClick={() => setInviting(true)}>Invite staff</Button>}
        emptyMessage="No staff found."
        noMatchMessage="No staff match your search or filters."
      />

      <InviteStaffDialog open={inviting} onClose={() => setInviting(false)} />
      <ChangeRoleDialog key={roleTarget?.id ?? 'none'} user={roleTarget} onClose={() => setRoleTarget(null)} />

      <ConfirmDialog
        open={!!target}
        title={`${activating ? 'Reactivate' : 'Deactivate'} ${target?.name || 'this person'}?`}
        confirmLabel={activating ? 'Reactivate' : 'Deactivate'}
        danger={!activating}
        busy={busy}
        error={error}
        onConfirm={confirm}
        onCancel={close}
      >
        {activating
          ? 'They will be able to sign in again.'
          : 'They will no longer be able to sign in. Their records are kept, and you can reactivate them at any time.'}
      </ConfirmDialog>
    </>
  );
}

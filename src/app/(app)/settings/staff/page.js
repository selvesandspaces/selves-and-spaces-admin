import { requireArea } from '@/lib/guard';
import { getStaffList } from '@/lib/services/staffService';
import { getStaffStatuses } from '@/lib/services/userService';
import SettingsPageHeader from '@/components/settings/SettingsPageHeader';
import StaffTable from '@/components/settings/StaffTable';

export default async function StaffSettingsPage() {
  const session = await requireArea('staff');
  const [staff, statuses] = await Promise.all([
    getStaffList(),
    getStaffStatuses().catch(() => ({})), // without it each row falls back to active/deactivated
  ]);

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <SettingsPageHeader
        title="Staff"
        count={staff.length}
        description="Everyone who works here. Customers are managed as clients, not here."
      />
      <StaffTable staff={staff} statuses={statuses} currentUserId={session.id} />
    </div>
  );
}

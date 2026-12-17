import { notFound } from 'next/navigation';
import { requireArea } from '@/lib/guard';
import { getStaff, getStaffList } from '@/lib/services/staffService';
import SettingsPageHeader from '@/components/settings/SettingsPageHeader';
import StaffProfileForm from '@/components/settings/StaffProfileForm';
import Badge from '@/components/ui/Badge';

export default async function StaffMemberPage({ params }) {
  await requireArea('staff');
  const { id } = await params;
  const [staff, all] = await Promise.all([getStaff(id), getStaffList()]);
  if (!staff) notFound();

  const supervisors = all.filter((s) => s.id !== staff.id && !s.deactivated).map((s) => ({ value: s.id, label: s.name }));

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <SettingsPageHeader title={staff.name} description={staff.email} />
      <div className="flex items-center gap-2 mb-6 -mt-3">
        <Badge status={staff.role} />
        <span className="text-xs text-plum-muted">
          {staff.activeClients} active client{staff.activeClients !== 1 ? 's' : ''} · {staff.referralsReceived} referral{staff.referralsReceived !== 1 ? 's' : ''}
        </span>
      </div>
      <StaffProfileForm key={staff.id} staff={staff} mode="admin" supervisors={supervisors} />
    </div>
  );
}

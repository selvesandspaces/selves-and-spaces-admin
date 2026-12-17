import { getProfile } from '@/lib/session';
import { getMyStaffProfile } from '@/lib/services/staffService';
import StaffProfileForm from '@/components/settings/StaffProfileForm';
import SettingsPageHeader from '@/components/settings/SettingsPageHeader';
import ProfileForm from '@/components/settings/ProfileForm';

export default async function ProfileSettingsPage() {
  const [profile, staff] = await Promise.all([getProfile(), getMyStaffProfile().catch(() => null)]);

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <SettingsPageHeader title="Profile" description="Your name, phone and address." />
      {/* key: restart the form's state if the saved profile changes underneath it */}
      <ProfileForm key={profile.name + profile.phone} profile={profile} />
      {staff && (
        <div className="mt-10">
          <h3 className="t-card-title mb-1">Staff profile</h3>
          <p className="text-sm text-plum-muted mb-4">Your professional details.</p>
          <StaffProfileForm staff={staff} mode="self" />
        </div>
      )}
    </div>
  );
}

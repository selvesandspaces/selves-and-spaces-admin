import { getSession } from '@/lib/session';
import SettingsHub from '@/components/settings/SettingsHub';

export default async function SettingsPage() {
  const session = await getSession();
  return <SettingsHub roles={session?.roles ?? []} />;
}

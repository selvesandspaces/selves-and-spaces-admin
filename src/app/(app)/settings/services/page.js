import { requireArea } from '@/lib/guard';
import { getServices } from '@/lib/services/billingService';
import SettingsPageHeader from '@/components/settings/SettingsPageHeader';
import ServicesTable from '@/components/settings/ServicesTable';

export default async function ServicesSettingsPage() {
  await requireArea('servicesManage');
  const services = await getServices({ includeInactive: true });

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <SettingsPageHeader
        title="Services"
        count={services.length}
        description="The price list used on invoices. Changing a price never alters invoices already created."
      />
      <ServicesTable services={services} />
    </div>
  );
}

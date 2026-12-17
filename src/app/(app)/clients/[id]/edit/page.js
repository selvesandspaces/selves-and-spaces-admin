import { notFound } from 'next/navigation';
import { getSession } from '@/lib/session';
import { can } from '@/lib/access';
import { getClient, getTherapists } from '@/lib/services/clientService';
import BackLink from '@/components/ui/BackLink';
import ClientForm from '@/components/clients/ClientForm';

export default async function EditClientPage({ params }) {
  const { id } = await params;
  const session = await getSession();
  const [client, therapists] = await Promise.all([
    getClient(id),
    can(session.roles, 'assignments') ? getTherapists().catch(() => null) : null,
  ]);
  if (!client) notFound();
  const canClinical = can(session.roles, 'clinical');
  if (!canClinical) client.clinicianRecommendations = '';

  return (
    <div className="p-4 sm:p-8 max-w-3xl mx-auto w-full space-y-5">
      <BackLink href={`/clients/${client.id}`}>{client.name}</BackLink>
      <h2 className="t-page-title">Edit {client.name}</h2>
      <ClientForm key={client.id} client={client} therapists={therapists} canClinical={canClinical} />
    </div>
  );
}

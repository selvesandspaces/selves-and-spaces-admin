import { getSession } from '@/lib/session';
import { can, isClinician } from '@/lib/access';
import { getTherapists } from '@/lib/services/clientService';
import BackLink from '@/components/ui/BackLink';
import ClientForm from '@/components/clients/ClientForm';

export default async function NewClientPage() {
  const session = await getSession();
  const therapists = can(session.roles, 'assignments') ? await getTherapists().catch(() => null) : null;

  return (
    <div className="p-4 sm:p-8 max-w-3xl mx-auto w-full space-y-5">
      <BackLink href="/clients">Clients</BackLink>
      <div>
      <h2 className="t-page-title mb-1">New client</h2>
      <p className="text-sm text-plum-muted mb-6">
        {isClinician(session.roles) && !can(session.roles, 'assignments')
          ? 'You will be assigned to this client automatically.'
          : 'Add a client record. You can assign a therapist afterwards.'}
      </p>
      <ClientForm therapists={therapists} canClinical={can(session.roles, 'clinical')} />
      </div>
    </div>
  );
}

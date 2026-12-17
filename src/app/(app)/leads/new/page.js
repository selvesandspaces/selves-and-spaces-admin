import { getSession } from '@/lib/session';
import BackLink from '@/components/ui/BackLink';
import LeadForm from '@/components/leads/LeadForm';

export default async function NewLeadPage() {
  const session = await getSession();

  return (
    <div className="p-4 sm:p-8 max-w-5xl mx-auto w-full space-y-5">
      <BackLink href="/leads">Leads</BackLink>
      <div>
        <h2 className="t-page-title mb-1">New lead</h2>
        <p className="text-sm text-plum-muted mb-6">Record an enquiry. New leads start as “Needs to be contacted” and are assigned to you.</p>
        <LeadForm me={{ id: session.id, role: session.role, name: session.name }} />
      </div>
    </div>
  );
}

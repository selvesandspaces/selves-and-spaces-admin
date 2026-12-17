import { notFound } from 'next/navigation';
import { getSession } from '@/lib/session';
import { getLead } from '@/lib/services/leadService';
import { getStaffList } from '@/lib/services/staffService';
import BackLink from '@/components/ui/BackLink';
import LeadForm from '@/components/leads/LeadForm';

export default async function EditLeadPage({ params }) {
  const { id } = await params;
  const [session, lead] = await Promise.all([getSession(), getLead(id)]);
  if (!lead) notFound();

  // Managers can't list staff, so they only see whether it's themselves.
  let managerName = '';
  if (lead.assignedManagerId) {
    if (lead.assignedManagerId === session.id) managerName = session.name || 'You';
    else if (session.role === 'admin') {
      const staff = await getStaffList().catch(() => []);
      managerName = staff.find((s) => s.id === lead.assignedManagerId)?.name ?? 'A coordinator';
    } else managerName = 'Another coordinator';
  }

  return (
    <div className="p-4 sm:p-8 max-w-5xl mx-auto w-full space-y-5">
      <BackLink href={`/leads/${lead.id}`}>{lead.name}</BackLink>
      <h2 className="t-page-title">Edit {lead.name}</h2>
      <LeadForm key={lead.id} lead={lead} managerName={managerName} me={{ id: session.id, role: session.role, name: session.name }} />
    </div>
  );
}

import { notFound } from 'next/navigation';
import { getSession } from '@/lib/session';
import { getLead } from '@/lib/services/leadService';
import { getStaffList } from '@/lib/services/staffService';
import BackLink from '@/components/ui/BackLink';
import LeadDetail from '@/components/leads/LeadDetail';

export default async function LeadDetailPage({ params }) {
  const { id } = await params;
  const [session, lead] = await Promise.all([getSession(), getLead(id)]);
  if (!lead) notFound();

  // Managers can't list staff, so they only see whether it's themselves.
  let managerName = '';
  if (lead.assignedManagerId) {
    if (lead.assignedManagerId === session.id) managerName = 'You';
    else if (session.role === 'admin') {
      const staff = await getStaffList().catch(() => []);
      managerName = staff.find((s) => s.id === lead.assignedManagerId)?.name ?? 'A coordinator';
    } else managerName = 'Another coordinator';
  }

  return (
    <div className="pt-4 sm:pt-6">
      <div className="px-4 sm:px-8"><BackLink href="/leads">Leads</BackLink></div>
      <LeadDetail key={lead.id} lead={lead} managerName={managerName} roles={session.roles} />
    </div>
  );
}

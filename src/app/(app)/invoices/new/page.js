import { requireArea } from '@/lib/guard';
import { getClients, getTherapists, getActiveAssignments } from '@/lib/services/clientService';
import { getBillers } from '@/lib/services/staffService';
import { getServices } from '@/lib/services/billingService';
import BackLink from '@/components/ui/BackLink';
import InvoiceForm from '@/components/billing/InvoiceForm';

export default async function NewInvoicePage({ searchParams }) {
  const session = await requireArea('invoices');
  const { contact, case: caseParam, step: stepParam } = await searchParams;
  const str = (v) => (typeof v === 'string' ? v : '');
  const isOps = session.roles.includes('admin') || session.roles.includes('coordinator'); // chooses who the invoice is issued under

  const [clients, services, therapists, assignments, billers] = await Promise.all([
    getClients(),
    getServices(),
    isOps ? getTherapists('therapy').catch(() => []) : [], // the admin and every clinician
    isOps ? getActiveAssignments().catch(() => []) : [],
    isOps ? getBillers().catch(() => []) : [],
  ]);

  // contactId -> therapist ids actively assigned, so the admin's therapist list follows the client.
  const assigned = {};
  for (const a of assignments) (assigned[a.contactId] ??= []).push(a.therapistId);

  return (
    <div className="flex-1 p-4 sm:p-6">
      <div className="max-w-4xl mx-auto w-full">
      <div className="mb-4"><BackLink href="/invoices">Invoices</BackLink></div>
      <h2 className="t-page-title mb-1">New invoice</h2>
      <p className="text-sm text-plum-muted mb-6">Created as a draft. Add the services to bill as line items; prices come from the service list and the totals below are an estimate.</p>
      <div>
      <InvoiceForm
        clients={clients.filter((c) => c.status === 'active').map((c) => ({ id: c.id, name: c.name, email: c.email }))}
        services={services.map((s) => ({ id: s.id, name: s.name, price: s.price, taxRate: s.taxRate, category: s.category }))}
        therapists={isOps ? therapists.map((t) => ({ id: t.id, name: t.name, role: t.role })) : null}
        assigned={assigned}
        billers={billers}
        canBillAssessment={isOps || session.roles.includes('consultant')}
        initialContactId={str(contact)}
        initialCaseId={str(caseParam)}
        initialStep={str(stepParam)}
      />
      </div>
      </div>
    </div>
  );
}

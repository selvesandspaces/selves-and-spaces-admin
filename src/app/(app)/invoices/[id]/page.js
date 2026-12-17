import { notFound } from 'next/navigation';
import { requireArea } from '@/lib/guard';
import { getInvoice } from '@/lib/services/invoiceService';
import { getClient } from '@/lib/services/clientService';
import BackLink from '@/components/ui/BackLink';
import LoadError from '@/components/ui/LoadError';
import InvoiceDetail from '@/components/billing/InvoiceDetail';

export default async function InvoiceDetailPage({ params }) {
  const session = await requireArea('invoices');
  const { id } = await params;
  let invoice;
  try {
    invoice = await getInvoice(id);
  } catch (err) {
    return (
      <div className="p-4 sm:p-6">
        <BackLink href="/invoices">Invoices</BackLink>
        <LoadError error={err} href={`/invoices/${id}`} what="this invoice" />
      </div>
    );
  }
  if (!invoice) notFound();
  const client = await getClient(invoice.contactId).catch(() => null);

  return (
    <InvoiceDetail
      key={`${invoice.id}-${invoice.status}-${invoice.amountPaid}-${invoice.total}-${invoice.dueDate}-${invoice.notes}`}
      invoice={invoice}
      canSettle={session.roles.includes('admin') || session.roles.includes('coordinator') || invoice.therapistId === session.id}
      client={client ? { id: client.id, name: client.name, email: client.email } : null}
    />
  );
}

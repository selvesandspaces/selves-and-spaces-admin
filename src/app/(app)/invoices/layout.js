import { requireArea } from '@/lib/guard';

export default async function InvoicesLayout({ children }) {
  await requireArea('invoices');
  return children;
}

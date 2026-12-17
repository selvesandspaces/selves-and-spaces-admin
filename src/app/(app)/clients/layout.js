import { requireArea } from '@/lib/guard';

export default async function ClientsLayout({ children }) {
  await requireArea('clients');
  return children;
}

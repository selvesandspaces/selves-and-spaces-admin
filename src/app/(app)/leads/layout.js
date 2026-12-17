import { requireArea } from '@/lib/guard';

export default async function LeadsLayout({ children }) {
  await requireArea('leads');
  return children;
}

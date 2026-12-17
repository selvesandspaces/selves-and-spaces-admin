import { requireArea } from '@/lib/guard';

export default async function CasesLayout({ children }) {
  await requireArea('cases');
  return children;
}

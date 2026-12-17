import { requireArea } from '@/lib/guard';

export default async function TasksLayout({ children }) {
  await requireArea('tasks');
  return children;
}

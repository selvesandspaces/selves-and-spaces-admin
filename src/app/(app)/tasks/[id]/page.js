import { notFound } from 'next/navigation';
import { getSession } from '@/lib/session';
import { ROLE_LABELS } from '@/lib/access';
import { getTask } from '@/lib/services/taskService';
import { getClients } from '@/lib/services/clientService';
import { getStaffList } from '@/lib/services/staffService';
import BackLink from '@/components/ui/BackLink';
import LoadError from '@/components/ui/LoadError';
import TaskDetail from '@/components/tasks/TaskDetail';

export const metadata = { title: 'Task' };

export default async function TaskDetailPage({ params }) {
  const session = await getSession();
  const { id } = await params;
  const isAdmin = session.roles.includes('admin');

  let task;
  try {
    task = await getTask(id);
  } catch (err) {
    if (err?.status === 404) notFound();
    return (
      <div className="p-4 sm:p-6">
        <BackLink href="/tasks">Tasks</BackLink>
        <LoadError error={err} href={`/tasks/${id}`} what="this task" />
      </div>
    );
  }

  // Pickers for the edit dialog are optional extras: a failure only hides them.
  const [clients, staff] = await Promise.all([
    getClients().catch(() => []),
    isAdmin ? getStaffList().catch(() => []) : [],
  ]);

  return (
    <TaskDetail
      key={`${task.id}-${task.status}-${task.dueDate}-${task.title}-${task.description}-${task.priority}-${task.assigneeId}-${task.contactId}`}
      task={task}
      userId={session.id}
      isAdmin={isAdmin}
      clients={clients.map((c) => ({ value: c.id, label: c.name, hint: c.email }))}
      staff={staff.filter((s) => !s.deactivated).map((s) => ({ value: s.id, label: s.name || s.email, hint: ROLE_LABELS[s.role] ?? s.role }))}
    />
  );
}

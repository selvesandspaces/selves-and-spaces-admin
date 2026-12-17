import { getSession } from '@/lib/session';
import { ROLE_LABELS } from '@/lib/access';
import { getTasks } from '@/lib/services/taskService';
import { getClients } from '@/lib/services/clientService';
import { getStaffList } from '@/lib/services/staffService';
import PageHeader from '@/components/ui/PageHeader';
import LoadError from '@/components/ui/LoadError';
import TasksTable from '@/components/tasks/TasksTable';

export const metadata = { title: 'Tasks' };

export default async function TasksPage() {
  const session = await getSession();
  const isAdmin = session.roles.includes('admin'); // the only one who sees everyone's tasks and assigns them

  let tasks;
  try {
    tasks = await getTasks({ scope: 'all' });
  } catch (err) {
    return (
      <div className="p-4 sm:p-8">
        <PageHeader title="Tasks" />
        <LoadError error={err} href="/tasks" what="tasks" />
      </div>
    );
  }

  // The client picker and (admin only) the staff picker are optional extras: a failure only hides them.
  const [clients, staff] = await Promise.all([
    getClients().catch(() => []),
    isAdmin ? getStaffList().catch(() => []) : [],
  ]);

  return (
    <div className="p-4 sm:p-8">
      <PageHeader title="Tasks" count={tasks.length}
        description={isAdmin ? 'Everyone’s tasks. Assign a task to a staff member when you add it.' : 'Your tasks, and any the admin has given you.'} />
      <TasksTable
        tasks={tasks}
        userId={session.id}
        isAdmin={isAdmin}
        clients={clients.map((c) => ({ value: c.id, label: c.name, hint: c.email }))}
        staff={staff.filter((s) => !s.deactivated).map((s) => ({ value: s.id, label: s.name || s.email, hint: ROLE_LABELS[s.role] ?? s.role }))}
      />
    </div>
  );
}

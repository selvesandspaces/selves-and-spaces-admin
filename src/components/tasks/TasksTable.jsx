'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import DataTable from '@/components/ui/DataTable';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import TaskDialog from './TaskDialog';
import { updateTaskAction, deleteTaskAction } from '@/lib/actions/taskActions';
import { TASK_STATUS_OPTIONS, isOpenTask } from '@/lib/tasks';
import { cn, formatDate } from '@/lib/utils';

const priorityCls = { high: 'text-red-700 font-medium', normal: 'text-ink', low: 'text-plum-muted' };

export default function TasksTable({ tasks, userId, isAdmin, clients, staff }) {
  const router = useRouter();
  const [editing, setEditing] = useState(null); // task, or {} for a new one
  const [removing, setRemoving] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);

  const rows = useMemo(() => tasks.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    dueDate: t.dueDate,
    priority: t.priority,
    status: t.status,
    overdue: t.overdue,
    assignee: t.assigneeId === userId ? 'You' : t.assigneeName || '—',
    givenBy: t.createdBy === t.assigneeId ? '' : t.createdBy === userId ? 'You' : t.createdByName || '',
    client: t.contactName,
    task: t,
  })), [tasks, userId]);

  async function setStatus(task, status) {
    setBusyId(task.id);
    setError(null);
    const res = await updateTaskAction(task.id, { status });
    setBusyId(null);
    if (!res.ok) setError(res.error);
    router.refresh();
  }

  async function remove() {
    setBusyId(removing.id);
    setError(null);
    const res = await deleteTaskAction(removing.id);
    setBusyId(null);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setRemoving(null);
    router.refresh();
  }

  const columns = [
    {
      key: 'title', label: 'Task', sortable: true,
      render: (r) => (
        <div className="min-w-0">
          <p className={cn('font-medium', isOpenTask(r.task) ? 'text-ink' : 'text-plum-muted line-through')}>{r.title}</p>
          {r.description && <p className="text-xs text-plum-muted line-clamp-1">{r.description}</p>}
          {r.client && <p className="text-xs text-plum-muted">Client: {r.client}</p>}
        </div>
      ),
    },
    {
      key: 'dueDate', label: 'Due', type: 'date', sortable: true,
      render: (r) => (
        <span className={cn(r.overdue && 'text-red-700 font-medium')}>
          {formatDate(r.dueDate)}{r.overdue && <span className="ml-1.5 text-xs">Overdue</span>}
        </span>
      ),
    },
    { key: 'priority', label: 'Priority', sortable: true, hideBelow: 'sm', render: (r) => <span className={cn('capitalize', priorityCls[r.priority])}>{r.priority}</span> },
    { key: 'assignee', label: 'Assigned to', sortable: true, hideBelow: 'md' },
    { key: 'givenBy', label: 'Given by', hideBelow: 'lg' },
    { key: 'status', label: 'Status', type: 'badge', sortable: true },
    {
      key: 'actions', label: '', noExport: true, align: 'right',
      render: (r) => {
        const t = r.task;
        const open = isOpenTask(t);
        const mayDelete = isAdmin || t.createdBy === userId;
        return (
          <div className="flex justify-end gap-1">
            {open ? (
              <Button size="sm" variant="ghost" disabled={busyId === t.id} onClick={() => setStatus(t, 'done')} aria-label={`Mark ${t.title} done`}>
                <Check className="w-3.5 h-3.5" /> Done
              </Button>
            ) : (
              <Button size="sm" variant="ghost" disabled={busyId === t.id} onClick={() => setStatus(t, 'todo')} aria-label={`Reopen ${t.title}`}>
                <RotateCcw className="w-3.5 h-3.5" /> Reopen
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => setEditing(t)} aria-label={`Edit ${t.title}`}><Pencil className="w-3.5 h-3.5" /></Button>
            {mayDelete && (
              <Button size="sm" variant="ghost" onClick={() => { setError(null); setRemoving(t); }} aria-label={`Delete ${t.title}`}><Trash2 className="w-3.5 h-3.5" /></Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <>
      <div className="flex justify-end mb-3">
        <Button onClick={() => setEditing({})}><Plus className="w-4 h-4" /> New task</Button>
      </div>
      {error && !removing && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
      <DataTable
        rows={rows}
        columns={columns}
        getHref="/tasks/{id}"
        searchKeys={['title', 'description', 'client', 'assignee', 'givenBy']}
        views={{ key: 'status', options: TASK_STATUS_OPTIONS }}
        dateFilter={{ key: 'dueDate', label: 'Due' }}
        defaultSort={{ key: 'dueDate', dir: 'asc' }}
        searchPlaceholder="Search tasks…"
        exportName="tasks"
        emptyMessage="No tasks yet. Add one to keep track of what needs doing."
        noMatchMessage="No tasks match your search or filters."
      />
      {editing && (
        <TaskDialog key={editing.id ?? 'new'} task={editing.id ? editing : null} onClose={() => setEditing(null)}
          isAdmin={isAdmin} userId={userId} clients={clients} staff={staff} />
      )}
      <ConfirmDialog open={!!removing} title="Delete this task?" confirmLabel="Delete" danger busy={!!busyId} error={error}
        onConfirm={remove} onCancel={() => setRemoving(null)}>
        {removing?.title} will be removed. This can&apos;t be undone.
      </ConfirmDialog>
    </>
  );
}

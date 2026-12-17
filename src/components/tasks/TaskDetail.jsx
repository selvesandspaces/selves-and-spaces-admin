'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import BackLink from '@/components/ui/BackLink';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import TaskDialog from './TaskDialog';
import { updateTaskAction, deleteTaskAction } from '@/lib/actions/taskActions';
import { isOpenTask } from '@/lib/tasks';
import { cn, formatDate } from '@/lib/utils';

function Row({ label, children }) {
  return (
    <div className="grid grid-cols-3 gap-3 py-2.5 border-b border-lilac/30 last:border-0 text-sm">
      <dt className="text-plum-muted">{label}</dt>
      <dd className="col-span-2 text-ink">{children}</dd>
    </div>
  );
}

export default function TaskDetail({ task, userId, isAdmin, clients, staff }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const open = isOpenTask(task);
  const mayDelete = isAdmin || task.createdBy === userId;

  async function setStatus(status) {
    setBusy(true);
    setError(null);
    const res = await updateTaskAction(task.id, { status });
    setBusy(false);
    if (!res.ok) setError(res.error);
    router.refresh();
  }

  async function remove() {
    setBusy(true);
    setError(null);
    const res = await deleteTaskAction(task.id);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.push('/tasks');
    router.refresh();
  }

  return (
    <div className="flex-1">
      <div className="px-4 sm:px-6 pt-4 sm:pt-6 max-w-3xl">
        <BackLink href="/tasks">Tasks</BackLink>
        <div className="flex items-start gap-3 flex-wrap mt-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="t-page-title">{task.title}</h2>
              <Badge status={task.status} />
              {task.overdue && <Badge status="overdue" />}
            </div>
            <p className="text-sm text-plum-muted mt-1">Due {formatDate(task.dueDate)}</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {open ? (
              <Button size="sm" onClick={() => setStatus('done')} disabled={busy}><Check className="w-3.5 h-3.5" /> Mark done</Button>
            ) : (
              <Button size="sm" variant="secondary" onClick={() => setStatus('todo')} disabled={busy}><RotateCcw className="w-3.5 h-3.5" /> Reopen</Button>
            )}
            <Button size="sm" variant="secondary" onClick={() => setEditing(true)} disabled={busy}><Pencil className="w-3.5 h-3.5" /> Edit</Button>
            {mayDelete && (
              <Button size="sm" variant="ghost" onClick={() => { setError(null); setRemoving(true); }} disabled={busy}><Trash2 className="w-3.5 h-3.5" /> Delete</Button>
            )}
          </div>
        </div>
        {error && !removing && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}

        <div className="mt-5 bg-white border border-lilac/40 rounded-xl p-4 sm:p-5">
          <h3 className="text-sm font-medium text-ink mb-2">Description</h3>
          {task.description
            ? <p className="text-sm text-ink whitespace-pre-wrap">{task.description}</p>
            : <p className="text-sm text-plum-muted">No description.</p>}
        </div>

        <dl className="mt-4 bg-white border border-lilac/40 rounded-xl px-4 sm:px-5 py-1">
          <Row label="Priority"><span className={cn('capitalize', task.priority === 'high' && 'text-red-700 font-medium')}>{task.priority}</span></Row>
          <Row label="Assigned to">{task.assigneeId === userId ? 'You' : task.assigneeName || '—'}</Row>
          <Row label="Created by">{task.createdBy === userId ? 'You' : task.createdByName || '—'}</Row>
          <Row label="Client">
            {task.contactId
              ? <Link href={`/clients/${task.contactId}`} className="text-plum hover:underline underline-offset-2">{task.contactName || 'View client'}</Link>
              : '—'}
          </Row>
          {task.completedAt && <Row label="Completed">{formatDate(task.completedAt)}</Row>}
        </dl>
      </div>

      {editing && <TaskDialog task={task} onClose={() => setEditing(false)} isAdmin={isAdmin} userId={userId} clients={clients} staff={staff} />}
      <ConfirmDialog open={removing} title="Delete this task?" confirmLabel="Delete" danger busy={busy} error={error}
        onConfirm={remove} onCancel={() => setRemoving(false)}>
        {task.title} will be removed. This can&apos;t be undone.
      </ConfirmDialog>
    </div>
  );
}

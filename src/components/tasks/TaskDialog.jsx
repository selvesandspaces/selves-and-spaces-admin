'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Field, { SelectField, TextareaField } from '@/components/ui/Field';
import DatePickerField from '@/components/ui/DatePickerField';
import SearchSelectField from '@/components/ui/SearchSelect';
import { createTaskAction, updateTaskAction } from '@/lib/actions/taskActions';
import { TASK_PRIORITY_OPTIONS, TASK_STATUS_OPTIONS } from '@/lib/tasks';
import { todayIst } from '@/lib/utils';

// Add or edit a task. Everyone can record a task for themselves; only the admin gets the "Assign to" picker.
export default function TaskDialog({ task, onClose, isAdmin, userId, clients, staff }) {
  const router = useRouter();
  const isEdit = !!task?.id;
  // The person it was given to (and who didn't create it) may only change its status.
  const statusOnly = isEdit && !isAdmin && task.createdBy !== userId;
  const [form, setForm] = useState(() => ({
    title: task?.title ?? '',
    description: task?.description ?? '',
    dueDate: task?.dueDate ?? todayIst(),
    priority: task?.priority ?? 'normal',
    status: task?.status ?? 'todo',
    assigneeId: task?.assigneeId ?? userId,
    contactId: task?.contactId ?? '',
  }));
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (f) => (e) => {
    setForm((p) => ({ ...p, [f]: e.target.value }));
    setErrors((p) => ({ ...p, [f]: undefined }));
  };

  async function submit(ev) {
    ev.preventDefault();
    const found = {};
    if (!form.title.trim()) found.title = 'Give the task a title.';
    if (!form.dueDate) found.dueDate = 'Choose a due date.';
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setError(null);
    let res;
    if (!isEdit) {
      res = await createTaskAction({
        title: form.title, description: form.description, dueDate: form.dueDate, priority: form.priority,
        contactId: form.contactId || undefined,
        assigneeId: isAdmin && form.assigneeId !== userId ? form.assigneeId : undefined,
      });
    } else if (statusOnly) {
      res = await updateTaskAction(task.id, { status: form.status });
    } else {
      const changes = {};
      if (form.title.trim() !== task.title) changes.title = form.title.trim();
      if (form.description.trim() !== task.description) changes.description = form.description.trim();
      if (form.dueDate !== task.dueDate) changes.dueDate = form.dueDate;
      if (form.priority !== task.priority) changes.priority = form.priority;
      if (form.status !== task.status) changes.status = form.status;
      if (form.contactId && form.contactId !== task.contactId) changes.contactId = form.contactId;
      if (isAdmin && form.assigneeId !== task.assigneeId) changes.assigneeId = form.assigneeId;
      if (!Object.keys(changes).length) {
        setBusy(false);
        setError('Nothing has changed.');
        return;
      }
      res = await updateTaskAction(task.id, changes);
    }
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      if (res.status === 409 || res.status === 404) router.refresh();
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <Modal open onClose={() => !busy && onClose()} title={isEdit ? 'Edit task' : 'New task'}
      footer={(
        <>
          <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="task-form" disabled={busy}>{busy ? 'Saving…' : isEdit ? 'Save changes' : 'Add task'}</Button>
        </>
      )}>
      <form id="task-form" onSubmit={submit} noValidate className="space-y-4 pt-1">
        {statusOnly && <p className="rounded-lg bg-brand/15 px-3 py-2 text-sm text-plum">This task was given to you, so you can update its status.</p>}
        <Field label="Title *" id="task-title" value={form.title} onChange={set('title')} error={errors.title} maxLength={200} disabled={statusOnly} />
        <TextareaField label="Description" id="task-desc" rows={4} value={form.description} onChange={set('description')} maxLength={5000} disabled={statusOnly} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <DatePickerField label="Due date *" id="task-due" value={form.dueDate} error={errors.dueDate} disabled={statusOnly}
            onChange={(v) => { setForm((p) => ({ ...p, dueDate: v })); setErrors((p) => ({ ...p, dueDate: undefined })); }} />
          <SelectField label="Priority" id="task-priority" value={form.priority} onChange={set('priority')} options={TASK_PRIORITY_OPTIONS} disabled={statusOnly} />
          {isEdit && <SelectField label="Status" id="task-status" value={form.status} onChange={set('status')} options={TASK_STATUS_OPTIONS} />}
        </div>
        {isAdmin && (
          <SearchSelectField label="Assign to" id="task-assignee" value={form.assigneeId} placeholder="Choose a staff member"
            options={staff} onChange={(v) => setForm((p) => ({ ...p, assigneeId: v }))}
            hint={form.assigneeId === userId ? 'Yourself. Pick someone else to assign this task.' : undefined} />
        )}
        {!statusOnly && clients.length > 0 && (
          <SearchSelectField label="Client (optional)" id="task-client" value={form.contactId} placeholder="Link a client"
            options={clients} onChange={(v) => setForm((p) => ({ ...p, contactId: v }))} />
        )}
        {error && <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
      </form>
    </Modal>
  );
}

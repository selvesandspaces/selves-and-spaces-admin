// Plain data for tasks, shared by the server pages and client components.

export const TASK_STATUS_OPTIONS = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
  { value: 'cancelled', label: 'Cancelled' },
];
export const TASK_STATUS_LABELS = Object.fromEntries(TASK_STATUS_OPTIONS.map((o) => [o.value, o.label]));

export const TASK_PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
];

export const isOpenTask = (t) => t.status === 'todo' || t.status === 'in_progress';

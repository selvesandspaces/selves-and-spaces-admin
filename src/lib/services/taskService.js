import { apiDelete, apiGet, apiGetAll, apiPatch, apiPost } from '@/lib/api/client';

// API (TaskOut): { id, title, description, due_date, priority (low|normal|high), status (todo|in_progress|done|cancelled),
//   assignee_id, assignee_name, created_by, created_by_name, contact_id, contact_name, completed_at, overdue }.
// Everyone sees the tasks assigned to or created by them; the admin sees all and is the only one who can assign to others.
export function fromApi(t) {
  return {
    id: t.id,
    title: t.title,
    description: t.description ?? '',
    dueDate: t.due_date,
    priority: t.priority,
    status: t.status,
    assigneeId: t.assignee_id,
    assigneeName: t.assignee_name ?? '',
    createdBy: t.created_by,
    createdByName: t.created_by_name ?? '',
    contactId: t.contact_id ?? '',
    contactName: t.contact_name ?? '',
    completedAt: t.completed_at ?? null,
    overdue: !!t.overdue,
  };
}

// Not cached: tasks change as people work. scope 'all' = everything the caller may see.
export async function getTasks({ scope = 'all', status, assigneeId, overdue } = {}) {
  const params = new URLSearchParams({ scope });
  if (status) params.set('status', status);
  if (assigneeId) params.set('assignee_id', assigneeId);
  if (overdue) params.set('overdue', 'true');
  return (await apiGetAll(`/tasks?${params}`)).map(fromApi);
}

export async function getTask(id) {
  return fromApi(await apiGet(`/tasks/${encodeURIComponent(id)}`));
}

// data: { title, description?, dueDate, priority?, assigneeId? (admin only), contactId? }
export async function createTask(data) {
  const body = { title: data.title.trim(), due_date: data.dueDate, priority: data.priority ?? 'normal' };
  if (data.description?.trim()) body.description = data.description.trim();
  if (data.assigneeId) body.assignee_id = data.assigneeId;
  if (data.contactId) body.contact_id = data.contactId;
  return fromApi(await apiPost('/tasks', body));
}

// changes: any of { title, description, dueDate, priority, status, assigneeId, contactId }. The API ignores null
// fields, so a saved description or client can be changed but not cleared.
export async function updateTask(id, changes) {
  const map = { title: 'title', description: 'description', dueDate: 'due_date', priority: 'priority', status: 'status', assigneeId: 'assignee_id', contactId: 'contact_id' };
  const body = {};
  for (const [k, api] of Object.entries(map)) if (changes[k] !== undefined) body[api] = changes[k];
  return fromApi(await apiPatch(`/tasks/${encodeURIComponent(id)}`, body));
}

export async function deleteTask(id) {
  return apiDelete(`/tasks/${encodeURIComponent(id)}`);
}

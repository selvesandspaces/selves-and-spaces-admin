import { apiGet } from '@/lib/api/client';
import { addDays } from '@/lib/utils';

export const AUDIT_PAGE_SIZE = 50;

// Suggestions for the action filter. The backend keeps adding actions (consultation.create,
// invoice.issue, ...), so the filter is free text and the page also suggests actions seen in the data.
export const AUDIT_ACTIONS = [
  'user.invite', 'user.role_change', 'user.activate', 'user.deactivate',
  'lead.create', 'lead.update', 'lead.convert',
  'contact.create', 'contact.update',
  'assignment.create', 'assignment.end',
  'staff.profile_update',
  'consultation.create', 'invoice.create', 'invoice.issue', 'invoice.cancel',
];

// API (AuditEntryOut): { id, actor_id, actor_role, action, entity_type, entity_id, metadata, created_at }
// Append-only, newest first. Offset-paged; a short page is the last one.
// since/until are IST calendar days ('YYYY-MM-DD'); until is inclusive. The API takes aware datetimes.
export async function getAuditLog({ page = 1, action, actorId, entityType, entityId, since, until } = {}) {
  const params = new URLSearchParams({
    limit: String(AUDIT_PAGE_SIZE),
    offset: String((page - 1) * AUDIT_PAGE_SIZE),
  });
  if (action) params.set('action', action);
  if (actorId) params.set('actor_id', actorId);
  if (entityType) params.set('entity_type', entityType);
  if (entityId) params.set('entity_id', entityId);
  if (since) params.set('since', `${since}T00:00:00+05:30`);
  if (until) params.set('until', `${addDays(until, 1)}T00:00:00+05:30`);

  const raw = await apiGet(`/admin/audit-log?${params}`);
  return raw.map((e) => ({
    id: e.id,
    actorId: e.actor_id ?? '',
    actorRole: e.actor_role ?? '',
    action: e.action,
    entityType: e.entity_type,
    entityId: e.entity_id ?? '',
    metadata: e.metadata ?? {},
    createdAt: e.created_at,
  }));
}

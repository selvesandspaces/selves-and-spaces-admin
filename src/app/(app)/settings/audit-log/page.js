import Link from 'next/link';
import { requireArea } from '@/lib/guard';
import { getAuditLog, AUDIT_ACTIONS, AUDIT_PAGE_SIZE } from '@/lib/services/auditService';
import { getStaffList } from '@/lib/services/staffService';
import SettingsPageHeader from '@/components/settings/SettingsPageHeader';
import DataTable from '@/components/ui/DataTable';
import { isDateKey } from '@/components/calendar/calUtils';
import { formatDateTime, shortId } from '@/lib/utils';
import { buttonClasses } from '@/components/ui/buttonStyles';

// "lead.convert" -> "Lead convert"
const ROLE_LABELS = { admin: 'Admin', coordinator: 'Coordinator', consultant: 'Consultant', specialist: 'Specialist', fellow: 'Fellow', customer: 'Customer' };

const COLUMNS = [
  { key: 'when', label: 'When', type: 'datetime', sortable: true },
  { key: 'who', label: 'Who', sortable: true },
  { key: 'roles', label: 'Role', type: 'chips', hideBelow: 'md' },
  { key: 'action', label: 'Action', sortable: true },
  { key: 'record', label: 'Record', hideBelow: 'md' },
  { key: 'details', label: 'Details', hideBelow: 'lg' },
];

const label = (action) => {
  const text = action.replace(/[._]/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

// Metadata holds ids and field names only (the backend keeps secrets and clinical text out of it).
function describe(metadata) {
  const parts = Object.entries(metadata).map(([k, v]) => {
    const value = Array.isArray(v) ? v.join(', ') : typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v);
    return `${k.replace(/_/g, ' ')}: ${value}`;
  });
  return parts.join(' · ');
}

export default async function AuditLogPage({ searchParams }) {
  await requireArea('audit');
  const params = await searchParams;
  const page = Math.min(10000, Math.max(1, parseInt(params.page, 10) || 1));
  const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const day = (v) => (isDateKey(v) ? v : '');
  const filters = {
    action: text(params.action, 100),
    entityType: text(params.entity_type, 50),
    entityId: text(params.entity_id, 64),
    since: day(params.since),
    until: day(params.until),
  };
  const active = Object.values(filters).some(Boolean);

  const [entries, staff] = await Promise.all([
    getAuditLog({ page, ...filters }),
    getStaffList().catch(() => []),
  ]);
  const names = new Map(staff.map((s) => [s.id, s.name]));

  const suggestions = [...new Set([...AUDIT_ACTIONS, ...entries.map((e) => e.action)])].sort();

  const href = (p) => {
    const q = new URLSearchParams();
    if (filters.action) q.set('action', filters.action);
    if (filters.entityType) q.set('entity_type', filters.entityType);
    if (filters.entityId) q.set('entity_id', filters.entityId);
    if (filters.since) q.set('since', filters.since);
    if (filters.until) q.set('until', filters.until);
    if (p > 1) q.set('page', String(p));
    const qs = q.toString();
    return `/settings/audit-log${qs ? `?${qs}` : ''}`;
  };

  const rows = entries.map((e) => ({
    id: e.id,
    when: e.createdAt,
    who: names.get(e.actorId) ?? (e.actorId ? `User ${shortId(e.actorId)}` : 'System'),
    roles: e.actorRole.split(',').filter(Boolean).map((r) => ({ label: ROLE_LABELS[r] ?? r, status: r })),
    action: label(e.action),
    record: [e.entityType && e.entityType.charAt(0).toUpperCase() + e.entityType.slice(1), e.entityId && shortId(e.entityId)].filter(Boolean).join(' · '),
    details: describe(e.metadata) || '—',
  }));

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <SettingsPageHeader title="Audit log" description="Who did what, newest first. Entries can’t be edited or deleted." />

      <form action="/settings/audit-log" className="flex flex-wrap items-end gap-3 mb-4">
        {[
          { id: 'action', label: 'Action', value: filters.action, list: 'audit-actions', placeholder: 'e.g. invoice.issue' },
          { id: 'entity_type', label: 'Record type', value: filters.entityType, placeholder: 'e.g. invoice' },
          { id: 'entity_id', label: 'Record ID', value: filters.entityId, placeholder: 'full ID' },
          { id: 'since', label: 'From', value: filters.since, type: 'date' },
          { id: 'until', label: 'To', value: filters.until, type: 'date' },
        ].map((f) => (
          <div key={f.id}>
            <label htmlFor={f.id} className="block text-xs font-semibold text-ink/70 uppercase tracking-wider mb-1.5">{f.label}</label>
            <input id={f.id} name={f.id} type={f.type ?? 'text'} defaultValue={f.value} list={f.list} placeholder={f.placeholder}
              autoComplete="off"
              className="px-3 py-2 text-sm bg-white border border-plum-muted/70 rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-brand/60 w-full sm:w-44" />
          </div>
        ))}
        <datalist id="audit-actions">
          {suggestions.map((a) => <option key={a} value={a}>{label(a)}</option>)}
        </datalist>
        <button type="submit" className={buttonClasses({ size: 'md' })}>
          Filter
        </button>
        {active && <Link href="/settings/audit-log" className="px-3 py-2 text-sm text-plum-muted hover:text-plum">Clear</Link>}
      </form>

      <DataTable
        rows={rows}
        columns={COLUMNS}
        searchKeys={['who', 'action', 'record', 'details']}
        dateFilter={{ key: 'when', label: 'When' }}
        defaultSort={{ key: 'when', dir: 'desc' }}
        pageSize={AUDIT_PAGE_SIZE}
        selectable={false}
        searchPlaceholder="Search this page…"
        exportName="audit-log"
        emptyMessage="No entries."
        noMatchMessage="No entries on this page match your search or filters."
      />

      <div className="flex items-center justify-between mt-4 text-sm">
        <span className="text-plum-muted">Page {page}</span>
        <div className="flex gap-2">
          {page > 1 && <Link href={href(page - 1)} className="px-3 py-1.5 rounded-lg border border-lilac/40 text-plum-muted hover:bg-mist transition-colors">Newer</Link>}
          {entries.length === AUDIT_PAGE_SIZE && <Link href={href(page + 1)} className="px-3 py-1.5 rounded-lg border border-lilac/40 text-plum-muted hover:bg-mist transition-colors">Older</Link>}
        </div>
      </div>
    </div>
  );
}

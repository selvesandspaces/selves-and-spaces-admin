import Link from 'next/link';
import { Pencil } from 'lucide-react';
import Badge from '@/components/ui/Badge';
import BackLink from '@/components/ui/BackLink';
import SessionNotes from './SessionNotes';
import { formatDate, formatDateTime, formatTime } from '@/lib/utils';

const btn = 'inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg border transition-colors';

function Card({ title, children }) {
  return (
    <section className="bg-white rounded-xl border border-lilac/30 p-6">
      <h2 className="t-card-title mb-4">{title}</h2>
      {children}
    </section>
  );
}

function Fact({ label, children }) {
  return (
    <div>
      <p className="t-label">{label}</p>
      <div className="mt-1 font-semibold text-ink">{children}</div>
    </div>
  );
}

// A schedule row: label + value (or "No information"), with a pencil / Add that opens the form on that field.
function Row({ label, value, href }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3 border-t border-lilac/30 first:border-t-0 first:pt-0">
      <div className="min-w-0">
        <p className="t-label">{label}</p>
        <p className={value ? 'text-ink' : 'text-plum-muted'}>{value || 'No information'}</p>
      </div>
      {href && (value
        ? <Link href={href} aria-label={`Edit ${label.toLowerCase()}`} className="p-1.5 rounded-md text-plum-muted hover:text-plum hover:bg-brand/10"><Pencil className="w-4 h-4" aria-hidden="true" /></Link>
        : <Link href={href} className="font-semibold text-plum hover:underline">Add</Link>)}
    </div>
  );
}

// The therapy session page: title "Session n of N", a tab per session, notes on the left, summary + schedule on the right.
export default function SessionLayout({ record, tabs, client, clientId, therapist, notice, canWrite, canEdit }) {
  const editBase = canEdit ? `/sessions/${record.id}/edit` : null;
  const completed = record.status === 'completed';
  // Sessions are completed in order: an earlier session that is still open (not completed, cancelled or missed) blocks this one.
  const blockedBy = tabs.find((t) => t.number < record.number && !['completed', 'cancelled', 'no_show'].includes(t.status))?.number ?? null;

  return (
    <div className="px-4 sm:px-8 py-8 max-w-5xl mx-auto w-full space-y-6 text-sm">
      <BackLink href="/sessions">Back to sessions</BackLink>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="t-page-title">
            Session {record.number} of {tabs.length}
          </h1>
          <p className="t-page-sub">{formatDateTime(record.start_at)} – {formatTime(record.end_at)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {record.case_id && <Link href={`/cases/${record.case_id}`} className={`${btn} border-brand text-plum hover:bg-brand/10`}>View case</Link>}
          {canEdit && (
            <Link href={`${editBase}`} className={`${btn} border-plum-muted/70 bg-white text-ink hover:bg-brand/10`}>
              <Pencil className="w-4 h-4" aria-hidden="true" /> Edit
            </Link>
          )}
        </div>
      </header>

      <nav aria-label="Sessions" className="flex flex-wrap gap-3">
        {tabs.map((t) => (
          <Link key={t.id} href={`/sessions/${t.id}`} scroll={false} aria-current={t.id === record.id ? 'page' : undefined}
            className={`rounded-lg border px-4 py-2 leading-tight ${
              t.id === record.id ? 'bg-brand text-mist border-brand' : 'bg-white text-ink border-lilac/50 hover:bg-brand/10'}`}>
            <span className="block text-sm font-semibold">Session {t.number}</span>
            <span className={`block text-xs ${t.id === record.id ? 'text-mist/90' : 'text-plum-muted'}`}>{formatDate(t.start_at)}</span>
            <span className={`block text-xs capitalize ${t.id === record.id ? 'text-mist/90' : 'text-plum-muted'}`}>{String(t.status).replace('_', ' ')}</span>
          </Link>
        ))}
      </nav>

      {notice && <p role="status" className="text-sm text-plum bg-brand/20 rounded-lg px-3 py-2">{notice}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-6 items-start">
        <SessionNotes key={record.id} sessionId={record.id} contactId={clientId} status={record.status} canWrite={canWrite} blockedBy={blockedBy} />

        <div className="space-y-6">
          <Card title="Summary">
            <div className="space-y-4">
              <Fact label="Status"><Badge status={record.status} /></Fact>
              <Fact label="Client">{client ? <Link href={`/clients/${clientId}`} className="hover:underline">{client.name}</Link> : '—'}</Fact>
              <Fact label="Therapist">{therapist || '—'}</Fact>
              <Fact label="Therapy">
                <span className="flex items-center gap-2"><Badge status={record.therapy_type ?? 'direct'} />
                  <span className="font-normal text-plum-muted">{tabs.length} session{tabs.length === 1 ? '' : 's'}</span></span>
              </Fact>
            </div>
          </Card>

          <Card title="Schedule">
            <Row label="Ends" value={record.end_at ? formatDateTime(record.end_at) : ''} href={editBase ? `${editBase}?field=end_at` : null} />
            {completed && (
              <Row label="Next session date" value={record.next_session_date ? formatDate(record.next_session_date) : ''}
                href={editBase ? `${editBase}?field=next_session_date` : null} />
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

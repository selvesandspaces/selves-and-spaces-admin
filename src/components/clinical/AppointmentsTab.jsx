import Link from 'next/link';
import Badge from '@/components/ui/Badge';
import { formatDateTime, formatTime } from '@/lib/utils';

const LINKS = [
  { tab: 'consultations', label: 'Record consultation' },
  { tab: 'assessments', label: 'Record assessment' },
  { tab: 'sessions', label: 'Record session' },
];

const TAB_OF = { consultation: 'consultations', assessment: 'assessments', therapy: 'sessions' };

// The client's appointments (past and upcoming 6 months). Admin and therapists can start a clinical record
// from one; the new-record page opens prefilled via ?appointment=.
export default function AppointmentsTab({ contactId, appointments, canRecord, error }) {
  if (error) return <p role="alert" className="text-sm text-red-700">Couldn’t load appointments: {error}</p>;
  if (appointments.length === 0) {
    return <p className="text-sm text-plum-muted italic">No appointments in the last or next 6 months.</p>;
  }
  return (
    <ul className="space-y-2">
      {appointments.map((a) => (
        <li key={a.id} className="bg-white rounded-xl border border-lilac/30 px-4 py-3 space-y-2">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-ink">{formatDateTime(a.start_at)} – {formatTime(a.end_at)}</p>
              <p className="text-xs text-plum-muted capitalize">{String(a.appointment_type ?? '').replace(/_/g, ' ')}</p>
            </div>
            <Badge status={a.status} />
          </div>
          {a.notes && <p className="text-sm text-plum-muted whitespace-pre-line">{a.notes}</p>}
          {canRecord && a.status !== 'cancelled' && (
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {/* A booking on a case already created its record: open it from the tab, don't make a second. */}
              {a.case_id && (
                <Link href={`/clients/${contactId}?tab=${TAB_OF[a.appointment_type] ?? 'consultations'}`}
                  className="text-xs font-medium text-plum hover:underline">Open record</Link>
              )}
              {!a.case_id && LINKS.map((l) => (
                <Link key={l.tab} href={`/clients/${contactId}/${l.tab}/new?appointment=${a.id}`}
                  className="text-xs font-medium text-plum hover:underline">{l.label}</Link>
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

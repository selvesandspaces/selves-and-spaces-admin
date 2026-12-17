import Link from 'next/link';
import Panel from './Panel';
import Badge from '@/components/ui/Badge';
import { formatDateTime, formatTime } from '@/lib/utils';

const str = (v) => (typeof v === 'string' ? v : '');
const typeLabel = (t) => (str(t) ? str(t).replace(/_/g, ' ') : 'Appointment');

// The API leaves these lists untyped, so only known keys are read and everything is optional.
function Row({ item, showDate }) {
  const name = str(item.contact_name) || 'Client';
  const start = str(item.start_at);
  const when = start ? (showDate ? formatDateTime(start) : formatTime(start)) : '';
  const body = (
    <>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-ink truncate">{name}</p>
        <p className="text-xs text-plum-muted capitalize">{[typeLabel(item.appointment_type), when].filter(Boolean).join(' · ')}</p>
      </div>
      {str(item.status) && <Badge status={str(item.status)} />}
    </>
  );
  const cls = 'flex items-center gap-3 px-5 py-3 border-b border-lilac/10 last:border-0';
  return str(item.contact_id) ? (
    <Link href={`/clients/${item.contact_id}`} className={`${cls} hover:bg-mist/50 transition-colors`}>{body}</Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

// A panel of appointments or sessions. showDate: include the day (for upcoming, not today's, lists).
export default function AppointmentRows({ title, items, empty, showDate = false, href }) {
  return (
    <Panel title={title} href={href} empty={empty}>
      {(items ?? []).map((item, i) => <Row key={str(item.id) || i} item={item} showDate={showDate} />)}
    </Panel>
  );
}

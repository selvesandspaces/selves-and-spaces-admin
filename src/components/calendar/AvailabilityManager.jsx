'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import DateTimeField from '@/components/ui/DateTimeField';
import {
  addBlockAction,
  deleteBlockAction,
} from '@/lib/actions/scheduleActions';
import { formatDate, formatDateTime, formatTime, todayIst, toIsoWithOffset } from '@/lib/utils';

function Card({ title, hint, children }) {
  return (
    <section className="rounded-xl border border-lilac/40 bg-white p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {hint && <p className="text-xs text-plum-muted mt-0.5 mb-3">{hint}</p>}
      {children}
    </section>
  );
}

function ErrorText({ error }) {
  return error ? (
    <p role="alert" className="mt-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
      {error}
    </p>
  ) : null;
}

// blocks: everyone's blocked time; busy: the user's own bookings (therapists only), else null.
export default function AvailabilityManager({ blocks, busy, windowDays }) {
  const router = useRouter();
  const [busyKey, setBusyKey] = useState(null);
  const [error, setError] = useState(null);
  const [block, setBlock] = useState({ date: todayIst(), start: '09:00', endDate: todayIst(), end: '10:00', reason: '' });

  async function act(key, fn, after) {
    setBusyKey(key);
    setError(null);
    const res = await fn();
    setBusyKey(null);
    if (!res.ok) return setError(res.error);
    after?.();
    router.refresh();
  }

  const addBlockTime = () => {
    const startAt = toIsoWithOffset(block.date, block.start || '00:00');
    const endAt = toIsoWithOffset(block.endDate, block.end || '00:00');
    if (!block.start || !block.end || Date.parse(endAt) <= Date.parse(startAt)) return setError('The block must end after it starts.');
    act('add-block', () => addBlockAction({ startAt, endAt, reason: block.reason.trim() || undefined }), () =>
      setBlock((b) => ({ ...b, reason: '' }))
    );
  };

  return (
    <div>
      <ErrorText error={error} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
      <Card title="Block time" hint="Leave, meetings or anything else that closes the calendar.">
        <div className="grid grid-cols-1 gap-3">
          <DateTimeField
            label="Starts"
            id="blk-start"
            date={block.date}
            time={block.start}
            onChange={({ date, time }) => setBlock((b) => ({ ...b, date, start: time, endDate: b.endDate < date ? date : b.endDate }))}
          />
          <DateTimeField
            label="Ends"
            id="blk-end"
            date={block.endDate}
            time={block.end}
            onChange={({ date, time }) => setBlock((b) => ({ ...b, endDate: date, end: time }))}
          />
        </div>
        <div className="mt-3">
          <Field label="Reason (optional)" id="blk-reason" maxLength={500} value={block.reason} onChange={(e) => setBlock({ ...block, reason: e.target.value })} />
        </div>
        <div className="mt-3 flex justify-end">
          <Button size="sm" onClick={addBlockTime} disabled={busyKey === 'add-block'}>
            {busyKey === 'add-block' ? 'Adding…' : 'Block time'}
          </Button>
        </div>
      </Card>
        <div className="space-y-6">
      <Card title="Blocked time" hint={`Everyone\u2019s blocked time for the next ${windowDays} days.`}>
        {blocks.length === 0 ? (
          <p className="text-sm text-plum-muted mb-0">No blocked time.</p>
        ) : (
          <ul className="divide-y divide-lilac/20 mb-0">
            {blocks.map((b) => (
              <li key={b.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="flex-1 min-w-0">
                  <span className="block text-xs font-medium text-plum">{b.mine ? 'You' : b.ownerName}</span>
                  <span className="text-ink">
                    {formatDateTime(b.startAt)} – {formatDateTime(b.endAt)}
                  </span>
                  {b.reason && <span className="block text-xs text-plum-muted truncate">{b.reason}</span>}
                </span>
                {b.mine && <button
                  type="button"
                  aria-label="Delete block"
                  disabled={busyKey === b.id}
                  onClick={() => act(b.id, () => deleteBlockAction(b.id))}
                  className="p-1.5 rounded-lg text-plum-muted hover:text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>}
              </li>
            ))}
          </ul>
        )}
      </Card>
      {busy && (
      <Card title="Booked (read-only)" hint="Times already taken by appointments. Reschedule them from the calendar.">
        {busy.length === 0 ? (
          <p className="text-sm text-plum-muted">Nothing booked in the next {windowDays} days.</p>
        ) : (
          <ul className="text-sm text-ink divide-y divide-lilac/20">
            {busy.map((i) => (
              <li key={i.startAt} className="py-1">
                {formatDate(i.startAt)}, {formatTime(i.startAt)} – {formatTime(i.endAt)}
              </li>
            ))}
          </ul>
        )}
      </Card>
      )}
        </div>
      </div>
    </div>
  );
}

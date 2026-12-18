'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import BackLink from '@/components/ui/BackLink';
import PageHeader from '@/components/ui/PageHeader';
import { TextareaField } from '@/components/ui/Field';
import DateTimeField from '@/components/ui/DateTimeField';
import { timeConflicts } from '@/lib/scheduleConflicts';
import { updateAppointmentAction, cancelAppointmentAction, getAvailabilityAction } from '@/lib/actions/scheduleActions';
import { formatDate, formatTime, istDateKey, toIsoWithOffset } from '@/lib/utils';
import { OPEN_STATUSES, TYPE_LABELS, hhmm } from './calUtils';
import { buttonClasses } from '@/components/ui/buttonStyles';

const CLINICAL_LINKS = {
  consultation: { tab: 'consultations', label: 'Record consultation' },
  assessment: { tab: 'assessments', label: 'Record assessment' },
  therapy: { tab: 'sessions', label: 'Record session' },
};

function Card({ title, children }) {
  return (
    <section className="bg-white rounded-xl border border-lilac/30 p-5 space-y-3">
      <h2 className="text-xs font-semibold text-muted uppercase tracking-wider">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex gap-3 py-1.5 text-sm">
      <dt className="w-24 flex-shrink-0 text-xs font-semibold uppercase tracking-wider text-ink/70 pt-0.5">{label}</dt>
      <dd className="text-ink min-w-0 break-words">{children}</dd>
    </div>
  );
}

const linkBtn =
  'px-3 py-1.5 text-xs font-medium rounded-lg border border-lilac bg-lilac-soft text-ink hover:bg-lilac/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60';

export default function AppointmentDetail({ appointment: a, isOps, canClinical, therapistName, from }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [start, setStart] = useState({ date: istDateKey(a.startAt), time: hhmm(a.startAt) });
  const [end, setEnd] = useState({ date: istDateKey(a.endAt), time: hhmm(a.endAt) });
  const [notes, setNotes] = useState(a.notes);
  const open = OPEN_STATUSES.includes(a.status);
  const clinical = CLINICAL_LINKS[a.type];
  const typeLabel = TYPE_LABELS[a.type] ?? a.type;
  const clientHref = `/clients/${a.contactId}`;
  const startMs = Date.parse(toIsoWithOffset(start.date, start.time));
  const endMs = Date.parse(toIsoWithOffset(end.date, end.time));
  const checkKey = open && endMs > startMs && endMs - startMs <= 60 * 86400000 ? `${startMs}|${endMs}` : null;
  const [avail, setAvail] = useState({ key: null, data: null });
  useEffect(() => {
    if (!checkKey) return;
    let stale = false;
    getAvailabilityAction({ therapistId: a.therapistId, startAt: toIsoWithOffset(start.date, start.time), endAt: toIsoWithOffset(end.date, end.time) })
      .then((res) => { if (!stale) setAvail({ key: checkKey, data: res.ok ? res.data : null }); });
    return () => { stale = true; };
  }, [checkKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const conflicts = checkKey && avail.key === checkKey && avail.data
    ? timeConflicts(avail.data, startMs, endMs, { startAt: a.startAt, endAt: a.endAt }) : [];
  const notesChanged = notes.trim() !== a.notes && notes.trim() !== '';

  async function update(input, message) {
    setBusy(true);
    setError(null);
    setNotice(null);
    const res = await updateAppointmentAction(a.id, input);
    setBusy(false);
    if (!res.ok) return setError(res.status === 409 ? res.error || 'That time is already taken. Pick a different time.' : res.error);
    setNotice(message);
    router.refresh();
  }

  const saveTimes = () => {
    if (!start.date || !start.time || !end.date || !end.time) return setError('Enter a start and an end date and time.');
    const startAt = toIsoWithOffset(start.date, start.time);
    const endAt = toIsoWithOffset(end.date, end.time);
    if (Date.parse(endAt) <= Date.parse(startAt)) return setError('The end must be after the start.');
    if (conflicts.length) return setError(conflicts[0]);
    update(
      { startAt, endAt },
      'Appointment rescheduled.'
    );
  };

  async function cancel() {
    setBusy(true);
    setError(null);
    const res = await cancelAppointmentAction(a.id);
    if (!res.ok) {
      setBusy(false);
      setError(res.error);
      return setConfirmCancel(false);
    }
    router.push(from || '/calendar');
    router.refresh();
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 sm:px-8 pt-6 sm:pt-8 pb-10 space-y-5 max-w-5xl">
        <BackLink href={from || '/calendar'}>Calendar</BackLink>
        <PageHeader
          title={typeLabel}
          description={`${formatDate(a.startAt)}, ${formatTime(a.startAt)} – ${formatTime(a.endAt)} IST`}
          actions={<Badge status={a.status} />}
        />

        {error && (
          <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}
        {notice && !error && (
          <p role="status" className="text-sm text-plum bg-brand/20 border border-brand/50 rounded-lg px-3 py-2">
            {notice}
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Card title="Details">
            <dl>
              <Row label="Client">
                <Link href={clientHref} className="font-medium text-plum hover:underline">
                  {a.contactName}
                </Link>
              </Row>
              <Row label="Therapist">{therapistName}</Row>
              <Row label="Type">{typeLabel}</Row>
              <Row label="When">
                {formatDate(a.startAt)}, {formatTime(a.startAt)} – {formatTime(a.endAt)} IST
              </Row>
              {a.caseId && (
                <Row label="Case">
                  <Link href={`/cases/${a.caseId}`} className="font-medium text-plum hover:underline">
                    View case
                  </Link>
                </Row>
              )}
            </dl>
            <div className="flex flex-wrap gap-2 pt-2">
              <Link href={clientHref} className={linkBtn}>
                Open client
              </Link>
              {canClinical && clinical && a.status !== 'cancelled' && (
                <Link
                  // A booking on a case already created its record; only older, case-less ones need a new record.
                  href={a.caseId ? `${clientHref}?tab=${clinical.tab}` : `${clientHref}?tab=${clinical.tab}&appointment=${a.id}`}
                  className={buttonClasses({ size: 'sm' })}
                >
                  {a.caseId ? 'Open record' : clinical.label}
                </Link>
              )}
            </div>
          </Card>

          {open ? (
            <Card title="Status">
              <p className="text-sm text-muted">Update where this appointment stands.</p>
              <div className="flex flex-wrap gap-2">
                {a.status !== 'confirmed' && (
                  <Button size="sm" variant="secondary" disabled={busy} onClick={() => update({ status: 'confirmed' }, 'Marked confirmed.')}>
                    Mark confirmed
                  </Button>
                )}
                <Button size="sm" variant="secondary" disabled={busy} onClick={() => update({ status: 'completed' }, 'Marked completed.')}>
                  Mark completed
                </Button>
                <Button size="sm" variant="secondary" disabled={busy} onClick={() => update({ status: 'no_show' }, 'Marked no show.')}>
                  No show
                </Button>
              </div>
            </Card>
          ) : (
            <Card title="Status">
              <p className="text-sm text-muted">This appointment can no longer be changed.</p>
            </Card>
          )}

          {open && (
            <Card title="Reschedule">
              <div className="space-y-3">
                <DateTimeField label="Start" id="resched-start" date={start.date} time={start.time} onChange={setStart} />
                <DateTimeField label="End" id="resched-end" date={end.date} time={end.time} onChange={setEnd} />
                {conflicts.length > 0 && (
                  <div role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {conflicts.map((w) => <p key={w}>{w}</p>)}
                  </div>
                )}
              </div>
              <div className="flex justify-end">
                <Button size="sm" onClick={saveTimes} disabled={busy || conflicts.length > 0}>
                  {busy ? 'Saving…' : 'Save new time'}
                </Button>
              </div>
            </Card>
          )}

          <Card title="Notes">
            {open ? (
              <>
                <TextareaField label="Notes" id="appt-notes" value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} />
                <div className="flex justify-end">
                  <Button size="sm" variant="secondary" disabled={busy || !notesChanged} onClick={() => update({ notes: notes.trim() }, 'Notes saved.')}>
                    Save notes
                  </Button>
                </div>
              </>
            ) : (
              <p className="text-sm text-ink whitespace-pre-wrap">{a.notes || 'No notes.'}</p>
            )}
          </Card>
        </div>

        {open && (
          <Card title="Cancel appointment">
            <p className="text-sm text-muted">The record stays for history and the time slot is released.</p>
            <Button size="sm" variant="danger" disabled={busy} onClick={() => setConfirmCancel(true)}>
              Cancel appointment
            </Button>
          </Card>
        )}
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this appointment?"
        confirmLabel="Cancel appointment"
        cancelLabel="Keep it"
        danger
        busy={busy}
        onConfirm={cancel}
        onCancel={() => setConfirmCancel(false)}
      >
        {a.contactName} on {formatDate(a.startAt)} at {formatTime(a.startAt)}. The record stays for history and the time slot is released.
      </ConfirmDialog>
    </div>
  );
}

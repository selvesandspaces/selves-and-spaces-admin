'use client';

import { useEffect, useState } from 'react';
import Select from '@/components/ui/Select';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, Plus, Clock } from 'lucide-react';
import Button from '@/components/ui/Button';
import { cn, todayIst } from '@/lib/utils';
import WeekGrid from './WeekGrid';
import DayList from './DayList';
import MonthGrid from './MonthGrid';
import NewAppointmentDialog from './NewAppointmentDialog';
import { rangeLabel, shiftDate, viewDays } from './calUtils';

const VIEWS = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];
const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'rescheduled', label: 'Rescheduled' },
  { value: 'no_show', label: 'No show' },
];
const selectClass =
  'px-3 py-1.5 text-sm bg-white border border-plum-muted/70 rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-brand/60';

// therapists: [{id, name}] for admin/manager, else null. clients: [{id, name}]. services: [{id, name, category, durationMinutes}].
export default function CalendarView({ view, date, therapist, status, scope = 'all', userId, appointments, blocks = [], therapists, clients, services = [] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  // `?book=1&contact=&case=[&therapist=]` (the case decides the type) (from a case page) opens the dialog prefilled once.
  const [draft, setDraft] = useState(() => {
    if (params.get('book') !== '1') return null;
    const contact = params.get('contact') ?? '';
    const t = params.get('therapist') ?? '';
    const caseId = /^[0-9a-f-]{36}$/i.test(params.get('case') ?? '') ? params.get('case') : '';
    return {
      key: 'prefill',
      date,
      time: '',
      contactId: clients.some((c) => c.id === contact) ? contact : '',
      therapist: therapists?.some((x) => x.id === t) ? t : '',
      caseId,
    };
  }); // { key, date, time, contactId?, type?, therapist? } when the new-appointment dialog is open
  const isOps = !!therapists;
  const mine = isOps && scope === 'mine';
  const qs = params.toString();
  const from = qs ? `${pathname}?${qs}` : pathname;
  const therapistNames = therapists ? Object.fromEntries(therapists.map((t) => [t.id, t.name])) : null;

  useEffect(() => {
    if (params.get('book') !== '1') return;
    const next = new URLSearchParams(params.toString());
    ['book', 'contact', 'type', 'case'].forEach((k) => next.delete(k));
    const q = next.toString();
    router.replace(q ? `${pathname}?${q}` : pathname);
    // Runs once on load: the draft was already captured from the URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function go(changes) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    router.push(`${pathname}?${next.toString()}`);
  }

  const days = viewDays(view, date);
  const openNew = (d = date, time = '') => setDraft({ key: Date.now(), date: d, time });

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="t-page-title">Calendar</h2>
          <p className="text-sm text-plum-muted">{rangeLabel(view, date)} · IST</p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/calendar/availability"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-lilac-soft text-ink border border-lilac hover:bg-lilac/50 transition-colors"
          >
            <Clock className="w-4 h-4" /> Availability
          </Link>
          <Button onClick={() => openNew()}>
            <Plus className="w-4 h-4" /> New appointment
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="inline-flex items-center gap-1">
          <Button variant="secondary" size="sm" aria-label="Previous" onClick={() => go({ date: shiftDate(view, date, -1) })}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button variant="secondary" size="sm" onClick={() => go({ date: todayIst() })}>
            Today
          </Button>
          <Button variant="secondary" size="sm" aria-label="Next" onClick={() => go({ date: shiftDate(view, date, 1) })}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
        <div className="inline-flex rounded-lg border border-plum-muted/70 overflow-hidden" role="group" aria-label="View">
          {VIEWS.map((v) => (
            <button
              key={v.value}
              type="button"
              aria-pressed={view === v.value}
              onClick={() => go({ view: v.value })}
              className={cn(
                'px-3 py-1.5 text-sm font-medium transition-colors',
                view === v.value ? 'bg-brand text-mist' : 'bg-white text-plum-muted hover:bg-lilac/20'
              )}
            >
              {v.label}
            </button>
          ))}
        </div>
        {isOps && (
          <div className="inline-flex rounded-lg border border-plum-muted/70 overflow-hidden" role="group" aria-label="Calendar">
            {[{ value: '', label: 'All calendars' }, { value: 'mine', label: 'My calendar' }].map((o) => (
              <button
                key={o.value}
                type="button"
                aria-pressed={(mine ? 'mine' : '') === o.value}
                onClick={() => go({ scope: o.value, therapist: '' })}
                className={cn(
                  'px-3 py-1.5 text-sm font-medium transition-colors',
                  (mine ? 'mine' : '') === o.value ? 'bg-brand text-mist' : 'bg-white text-plum-muted hover:bg-lilac/20'
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
        )}
        {isOps && !mine && (
          <Select
            aria-label="Therapist"

            value={therapist}
            onChange={(e) => go({ therapist: e.target.value })}
            options={[{ value: '', label: 'All therapists' }, ...therapists.map((t) => ({ value: t.id, label: t.name }))]}
            className={selectClass}
          />
        )}
        <Select
          aria-label="Status"
          value={status}
          onChange={(e) => go({ status: e.target.value })}
          options={STATUS_OPTIONS}
          className={selectClass}
        />
      </div>

      {view === 'week' && <WeekGrid days={days} appointments={appointments} blocks={blocks} from={from} onCreate={openNew} therapistNames={therapistNames} />}
      {view === 'day' && <DayList appointments={appointments} blocks={blocks} date={date} therapistNames={therapistNames} from={from} />}
      {view === 'month' && (
        <MonthGrid days={days} month={date.slice(0, 7)} appointments={appointments} blocks={blocks} onOpenDay={(d) => go({ view: 'day', date: d })} />
      )}

      {draft && (
        <NewAppointmentDialog
          key={draft.key}
          initialDate={draft.date}
          initialTime={draft.time}
          clients={clients}
          services={services}
          therapists={therapists}
          initialContactId={draft.contactId}
          initialCaseId={draft.caseId}
          initialTherapist={draft.therapist || (mine && therapists?.some((t) => t.id === userId) ? userId : therapist)}
          onClose={() => setDraft(null)}
        />
      )}
    </div>
  );
}

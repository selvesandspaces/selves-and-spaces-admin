'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { TriangleAlert } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import { SelectField, TextareaField } from '@/components/ui/Field';
import DateTimeField from '@/components/ui/DateTimeField';
import SearchSelectField from '@/components/ui/SearchSelect';
import { timeConflicts } from '@/lib/scheduleConflicts';
import { createAppointmentAction, getAvailabilityAction, getNextFreeAction, getActiveAssignmentsAction, getOpenCasesAction } from '@/lib/actions/scheduleActions';
import { bookingState } from '@/components/cases/CaseActions';
import { stageName, reviewStage } from '@/lib/assessmentPlan';
import { PATHWAY_LABELS, CASE_STAGE_LABELS } from '@/lib/api/enums';
import { assignTherapistAction } from '@/lib/actions/clientActions';
import { formatDate, formatTime, toIsoWithOffset, istDateKey, todayIst } from '@/lib/utils';

const DEFAULT_MINUTES = 60; // used only when the chosen service has no duration set
const STEP = 15; // minutes: the time pickers run in quarter hours
const MAX_MINUTES = 8 * 60; // the API refuses a longer appointment
const MAX_CHECK_DAYS = 60; // the availability lookup covers at most 62 days

// Date/time helpers (all business-timezone, IST): 'YYYY-MM-DD' + 'HH:mm' <-> epoch ms.
const toMs = (date, time) => Date.parse(toIsoWithOffset(date, time));
const fromMs = (ms) => ({
  date: istDateKey(new Date(ms)),
  time: new Date(ms).toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }),
});
const nextQuarter = () => fromMs(Math.ceil(Date.now() / (STEP * 60000)) * STEP * 60000);
const lengthText = (min) => `${min >= 60 ? `${Math.floor(min / 60)} h ` : ''}${min % 60 ? `${min % 60} min` : ''}`.trim();
const ROLE_NAMES = { admin: 'Admin', consultant: 'Consultant', specialist: 'Specialist', fellow: 'Fellow' };

// therapists: [{id, name}] for admin/manager; null for a therapist (the API uses their own calendar).
export default function NewAppointmentDialog({ initialDate, initialTime, initialContactId, initialCaseId, clients, services = [], therapists, initialTherapist, onClose }) {
  const isOps = !!therapists;
  const [contactId, setContactId] = useState(initialContactId || '');
  const [therapistId, setTherapistId] = useState(initialTherapist || '');
  const [caseId, setCaseId] = useState(initialCaseId || '');
  const [cases, setCases] = useState({ key: null, list: [], error: null });
  const [serviceId, setServiceId] = useState('');
  const [start, setStart] = useState(() => {
    const now = nextQuarter();
    return { date: initialDate || now.date, time: initialTime || (initialDate && initialDate !== todayIst() ? '09:00' : now.time) };
  });
  const [endEdit, setEndEdit] = useState(null); // { date, time } once the user changes the end; until then it follows start + duration
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [needAssign, setNeedAssign] = useState(false);
  const [assign, setAssign] = useState({ key: null, ids: null, selfId: '' });

  // Active therapists for the chosen client (null when unreadable: the server then decides).
  useEffect(() => {
    if (!contactId) return;
    let stale = false;
    getActiveAssignmentsAction(contactId).then((res) => {
      if (!stale) setAssign({ key: contactId, ids: res.ok ? res.data.ids : null, selfId: res.ok ? res.data.selfId : '' });
    });
    return () => {
      stale = true;
    };
  }, [contactId]);

  // A booking belongs to one of the client's open cases: its stage decides the type, its payment the go-ahead.
  useEffect(() => {
    if (!contactId) return;
    let stale = false;
    getOpenCasesAction(contactId).then((res) => {
      if (stale) return;
      const list = res.ok ? res.data : [];
      setCases({ key: contactId, list, error: res.ok ? null : res.error });
      setCaseId((cur) => (list.some((c) => c.id === cur) ? cur : list.length === 1 ? list[0].id : ''));
    });
    return () => {
      stale = true;
    };
  }, [contactId]);

  const caseList = cases.key === contactId ? cases.list : [];
  const chosenCase = caseList.find((c) => c.id === caseId);
  const booking = chosenCase ? bookingState(chosenCase) : null;
  const type = booking?.type ?? '';

  // The service decides how long the booking is: its duration blocks that much of the calendar.
  const serviceList = type ? services.filter((s) => s.category === type) : [];
  const service = serviceList.find((s) => s.id === serviceId) ?? (serviceList.length === 1 ? serviceList[0] : null);
  const minutes = service ? service.durationMinutes ?? DEFAULT_MINUTES : null;
  const buffer = service ? service.bufferMinutes ?? 15 : 0; // kept free before and after other bookings

  const assignIds = assign.key === contactId ? assign.ids : null;
  // Ops pick the therapist; the case's therapist, or a single active therapist on the client, is chosen for them.
  // A consultation is the admin's or a consultant's, so a default who isn't one is left for the user to choose.
  const mayTake = (id) => type !== 'consultation' || !therapists?.find((t) => t.id === id)?.role || ['admin', 'consultant'].includes(therapists.find((t) => t.id === id).role);
  // An assessment's handler is chosen afresh for every session, so nothing is pre-selected for it.
  const defaultTherapist = type === 'assessment' ? '' : chosenCase?.therapistId || (assignIds?.length === 1 ? assignIds[0] : '');
  const effTherapist = isOps
    ? therapistId || (mayTake(defaultTherapist) ? defaultTherapist : '')
    : '';
  const checkId = isOps ? effTherapist : assign.key === contactId ? assign.selfId : '';
  // Picking an assessment's handler assigns them to the client when the booking is made, so no separate step.
  const notAssigned = type !== 'assessment' && !!contactId && !!checkId && assignIds !== null && !assignIds.includes(checkId);

  // Each person's next free time (for the service's length once chosen), so the handler can be picked by availability.
  const [nextFree, setNextFree] = useState({ key: null, byId: {} });
  const nextKey = isOps && type ? `${type}|${minutes ?? DEFAULT_MINUTES}|${buffer}` : null;
  useEffect(() => {
    if (!nextKey) return;
    let stale = false;
    getNextFreeAction({ step: type, minutes: minutes ?? DEFAULT_MINUTES, bufferMinutes: buffer }).then((res) => {
      if (!stale) setNextFree({ key: nextKey, byId: res.ok ? Object.fromEntries(res.data.map((r) => [r.therapistId, r.nextFreeSlot])) : {} });
    });
    return () => {
      stale = true;
    };
  }, [nextKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const freeOf = (id) => (nextFree.key === nextKey ? nextFree.byId[id] : undefined);
  const handlerOptions = (therapists ?? []).filter((t) => mayTake(t.id))
    .sort((a, b) => (freeOf(a.id) ? Date.parse(freeOf(a.id)) : Infinity) - (freeOf(b.id) ? Date.parse(freeOf(b.id)) : Infinity))
    .map((t) => {
      const free = freeOf(t.id);
      const when = nextFree.key !== nextKey ? '' : free ? ` \u00b7 next free ${formatDate(free)} ${formatTime(free)}` : ' \u00b7 no free time in 2 weeks';
      return { value: t.id, label: `${t.name}${ROLE_NAMES[t.role] ? ` \u00b7 ${ROLE_NAMES[t.role]}` : ''}${when}` };
    });

  // Free start and end. The end follows start + the service's length until the user sets it; it can never be shorter than that length.
  const startMs = start.date && start.time ? toMs(start.date, start.time) : NaN;
  const autoEnd = Number.isNaN(startMs) || !minutes ? { date: '', time: '' } : fromMs(startMs + minutes * 60000);
  const end = endEdit ?? autoEnd;
  const endMs = end.date && end.time ? toMs(end.date, end.time) : NaN;
  const length = Number.isNaN(startMs) || Number.isNaN(endMs) ? null : Math.round((endMs - startMs) / 60000);
  const tooShort = length !== null && !!minutes && length < minutes;
  const lengthError = length !== null && length <= 0 ? 'The end must be after the start.'
    : length !== null && length > MAX_MINUTES ? 'An appointment can be at most 8 hours long.'
    : tooShort ? `${service.name} takes at least ${lengthText(minutes)}.` : null;

  // A clash with the therapist's other sessions or their unavailable time blocks the booking (working hours don't matter).
  const checkTherapist = isOps ? effTherapist : 'self';
  const checkKey = checkTherapist && length !== null && !lengthError && length <= MAX_CHECK_DAYS * 24 * 60
    ? `${checkTherapist}|${start.date}|${start.time}|${end.date}|${end.time}` : null;
  const [avail, setAvail] = useState({ key: null, data: null });
  useEffect(() => {
    if (!checkKey) return;
    let stale = false;
    getAvailabilityAction({ therapistId: effTherapist, startAt: toIsoWithOffset(start.date, start.time), endAt: toIsoWithOffset(end.date, end.time) })
      .then((res) => { if (!stale) setAvail({ key: checkKey, data: res.ok ? res.data : null }); });
    return () => { stale = true; };
  }, [checkKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const conflicts = checkKey && avail.key === checkKey && avail.data ? timeConflicts(avail.data, startMs, endMs) : [];

  async function submit(skipAssignCheck = false) {
    setError(null);
    if (!contactId) return setError('Choose a client.');
    if (!chosenCase) return setError(caseList.length === 0 ? 'This client has no open case. Open a case first.' : 'Choose the case this booking belongs to.');
    if (booking.reason) return setError(booking.reason);
    if (isOps && !effTherapist) return setError('Choose a therapist.');
    if (!service) return setError(serviceList.length === 0 ? `No active ${type} service exists. Ask an admin to add one.` : 'Choose a service.');
    if (notAssigned && skipAssignCheck !== true) return setNeedAssign(true);
    if (Number.isNaN(startMs)) return setError('Enter a start date and time.');
    if (Number.isNaN(endMs)) return setError('Enter an end date and time.');
    if (lengthError) return setError(lengthError);
    if (conflicts.length) return setError(conflicts[0]);
    const startAt = toIsoWithOffset(start.date, start.time);
    const endAt = toIsoWithOffset(end.date, end.time);
    setBusy(true);
    const res = await createAppointmentAction({
      contactId,
      therapistId: effTherapist || undefined,
      caseId,
      type,
      startAt,
      endAt,
      notes: notes.trim() || undefined,
      serviceId: service.id,
    });
    setBusy(false);
    if (!res.ok) {
      if (res.status === 422 && /assign/i.test(res.error)) return setNeedAssign(true);
      return setError(res.error);
    }
    onClose();
  }

  async function assignNow() {
    setBusy(true);
    const res = await assignTherapistAction(contactId, effTherapist, 'Assigned while booking an appointment');
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setAssign((a) => ({ ...a, key: contactId, ids: [...(a.key === contactId ? a.ids ?? [] : []), effTherapist] }));
    setNeedAssign(false);
    submit(true);
  }

  return (
    <Modal
      open
      size="lg"
      onClose={busy ? undefined : onClose}
      title="New appointment"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={() => submit()} disabled={busy || conflicts.length > 0}>
            {busy ? 'Booking…' : 'Book appointment'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <SearchSelectField
          label="Client"
          id="appt-client"
          value={contactId}
          onChange={setContactId}
          options={clients.map((c) => ({ value: c.id, label: c.name }))}
          placeholder={clients.length === 0 ? 'No clients available' : 'Search or select a client'}
        />

        {booking?.reason && (
          <p role="status" className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            {booking.reason}{' '}
            <Link href={`/cases/${caseId}`} className="text-plum underline">Open the case</Link>
          </p>
        )}

        {booking && !booking.reason && type && (() => {
          const cap = chosenCase.entitlements.find((e) => e.category === type);
          const nextStage = stageName(chosenCase.assessmentStage ?? 1, chosenCase.assessmentCount);
          return (
            <p className="text-sm text-plum bg-brand/15 rounded-lg px-3 py-2">
              {type === 'assessment' ? `Booking ${nextStage} (${chosenCase.assessmentStage} of ${reviewStage(chosenCase.assessmentCount)}). ` : ''}
              {cap.remaining} of {cap.paid} paid {type === 'therapy' ? 'therapy sessions' : type === 'assessment' ? 'assessments' : 'consultations'} left to book.
            </p>
          );
        })()}

        {isOps && (
          <SelectField
            label={type === 'assessment' ? 'Assessment handler' : type === 'consultation' ? 'Consultant' : 'Therapist'}
            id="appt-therapist"
            value={effTherapist}
            placeholder={type === 'consultation' ? 'Choose a consultant' : 'Choose a therapist'}
            options={handlerOptions}
            onChange={(e) => setTherapistId(e.target.value)}
            hint={type === 'assessment' ? 'Choose who takes this session; it is billed under the case\u2019s assessment coordinator. Picking them assigns them to this client, and the times below are theirs.' : type === 'consultation' ? 'Consultations can only be taken by the admin or a consultant. The client must be assigned to them.' : 'The client must be assigned to this therapist.'}
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SelectField
            label="Case"
            id="appt-case"
            value={caseId}
            onChange={(e) => setCaseId(e.target.value)}
            placeholder={!contactId ? 'Choose a client first' : caseList.length === 0 ? 'No open case' : 'Choose a case'}
            options={caseList.map((c) => ({ value: c.id, label: `${PATHWAY_LABELS[c.pathway]} · ${CASE_STAGE_LABELS[c.stage]}` }))}
            hint={type ? `Books a ${type}.` : cases.error || undefined}
          />
          <SelectField
            label="Service"
            id="appt-service"
            value={service?.id ?? ''}
            onChange={(e) => { setServiceId(e.target.value); setEndEdit(null); }}
            placeholder={!type ? 'Choose a case first' : serviceList.length === 0 ? `No ${type} service` : 'Choose a service'}
            options={serviceList.map((s) => ({ value: s.id, label: `${s.name}${s.durationMinutes ? ` · ${s.durationMinutes} min` : ''}` }))}
            hint={service ? (service.durationMinutes ? `Blocks ${service.durationMinutes} minutes, with ${buffer} minutes kept free before and after.` : `This service has no duration set, so ${DEFAULT_MINUTES} minutes is used. Set it under Settings → Services.`) : undefined}
          />
        </div>

        {type === 'therapy' && chosenCase?.nextSessionDate && (
          <p className="text-sm text-plum bg-brand/15 rounded-lg px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            Therapist suggested the next session on {formatDate(chosenCase.nextSessionDate)}.
            {start.date !== chosenCase.nextSessionDate && (
              <button type="button" className="font-medium underline"
                onClick={() => { setStart((st) => ({ ...st, date: chosenCase.nextSessionDate })); setEndEdit(null); }}>Use this date</button>
            )}
          </p>
        )}

        <div className="space-y-3">
          <DateTimeField label="Start" id="appt-start" date={start.date} time={start.time}
            onChange={(v) => { setStart(v); }} />
          <DateTimeField label="End" id="appt-end" date={end.date} time={end.time}
            onChange={(v) => setEndEdit(v)} error={lengthError}
            hint={service && length !== null && !lengthError ? `Duration ${lengthText(length)}${minutes ? ` (minimum ${lengthText(minutes)})` : ''}.` : !service ? 'Choose a service to set the minimum duration.' : undefined} />
        </div>

        <TextareaField label="Notes (optional)" id="appt-new-notes" value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} />

        {(needAssign || notAssigned) && (
          <div role="alert" className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 space-y-2">
            <p>This client is not assigned to this therapist yet. Assign them before booking.</p>
            <div className="flex flex-wrap items-center gap-3">
              {isOps && effTherapist && (
                <Button size="sm" variant="secondary" onClick={assignNow} disabled={busy}>
                  Assign this therapist
                </Button>
              )}
              <Link href={`/clients/${contactId}`} className="text-plum underline text-sm">
                Open client
              </Link>
            </div>
          </div>
        )}

        {conflicts.length > 0 && (
          <div role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {conflicts.map((w) => <p key={w}>{w}</p>)}
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}

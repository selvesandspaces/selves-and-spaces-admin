'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { TriangleAlert } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import { SelectField, TextareaField } from '@/components/ui/Field';
import DatePickerField from '@/components/ui/DatePickerField';
import SearchSelectField from '@/components/ui/SearchSelect';
import { createAppointmentAction, getSlotsAction, getNextFreeAction, getActiveAssignmentsAction, getOpenCasesAction } from '@/lib/actions/scheduleActions';
import { bookingState } from '@/components/cases/CaseActions';
import { stageName, reviewStage } from '@/lib/assessmentPlan';
import { PATHWAY_LABELS, CASE_STAGE_LABELS } from '@/lib/api/enums';
import { assignTherapistAction } from '@/lib/actions/clientActions';
import { cn, formatDate, formatTime, toIsoWithOffset, todayIst } from '@/lib/utils';

const DEFAULT_MINUTES = 60; // used only when the chosen service has no duration set
const ROLE_NAMES = { admin: 'Admin', consultant: 'Consultant', specialist: 'Specialist', fellow: 'Fellow' };

// therapists: [{id, name}] for admin/manager; null for a therapist (the API uses their own calendar).
export default function NewAppointmentDialog({ initialDate, initialTime, initialContactId, initialCaseId, clients, services = [], therapists, initialTherapist, onClose }) {
  const isOps = !!therapists;
  const [contactId, setContactId] = useState(initialContactId || '');
  const [therapistId, setTherapistId] = useState(initialTherapist || '');
  const [caseId, setCaseId] = useState(initialCaseId || '');
  const [cases, setCases] = useState({ key: null, list: [], error: null });
  const [serviceId, setServiceId] = useState('');
  const [date, setDate] = useState(initialDate || todayIst());
  const [slotStart, setSlotStart] = useState('');
  const [notes, setNotes] = useState('');
  const [slots, setSlots] = useState({ key: null, list: [], error: null });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [slotTaken, setSlotTaken] = useState(false);
  const [needAssign, setNeedAssign] = useState(false);
  const [tick, setTick] = useState(0); // bumped to force a fresh slot list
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

  // A slot belongs to one therapist: drop the pick (and the loaded list) when the effective therapist changes.
  const [slotTherapist, setSlotTherapist] = useState(effTherapist);
  if (slotTherapist !== effTherapist) {
    setSlotTherapist(effTherapist);
    setSlotStart('');
    setSlots({ key: null, list: [], error: null });
  }

  const slotKey = (isOps && !effTherapist) || !minutes ? null : `${effTherapist}|${date}|${minutes}|${buffer}|${tick}`;
  const loading = !!slotKey && slots.key !== slotKey;

  useEffect(() => {
    if (!slotKey || !date) return;
    let stale = false;
    getSlotsAction({ therapistId: effTherapist, contactId, date, minutes, bufferMinutes: buffer }).then((res) => {
      if (stale) return;
      setSlots({ key: slotKey, list: res.ok ? res.data : [], error: res.ok ? null : res.error });
    });
    return () => {
      stale = true;
    };
  }, [slotKey, effTherapist, contactId, date, minutes, buffer]);

  const slotList = slots.key === slotKey ? slots.list : [];
  const slot = slotList.find((s) => s.startAt === slotStart);

  async function submit(skipAssignCheck = false) {
    setError(null);
    setSlotTaken(false);
    if (!contactId) return setError('Choose a client.');
    if (!chosenCase) return setError(caseList.length === 0 ? 'This client has no open case. Open a case first.' : 'Choose the case this booking belongs to.');
    if (booking.reason) return setError(booking.reason);
    if (isOps && !effTherapist) return setError('Choose a therapist.');
    if (!service) return setError(serviceList.length === 0 ? `No active ${type} service exists. Ask an admin to add one.` : 'Choose a service.');
    if (notAssigned && skipAssignCheck !== true) return setNeedAssign(true);
    if (!date) return setError('Choose a date.');
    if (!slot) return setError('Pick a time slot.');
    const { startAt, endAt } = slot;
    setBusy(true);
    const res = await createAppointmentAction({
      contactId,
      therapistId: effTherapist || undefined,
      caseId,
      type,
      startAt,
      endAt,
      notes: notes.trim() || undefined,
    });
    setBusy(false);
    if (!res.ok) {
      if (res.status === 409 && /overlap|already has an appointment|blocked/i.test(res.error)) {
        // Someone else got there first (or the time is blocked): reload the free slots.
        setSlotTaken(true);
        setSlotStart('');
        setTick((t) => t + 1);
        return;
      }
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
          <Button onClick={() => submit()} disabled={busy}>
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
            onChange={(e) => { setServiceId(e.target.value); setSlotStart(''); }}
            placeholder={!type ? 'Choose a case first' : serviceList.length === 0 ? `No ${type} service` : 'Choose a service'}
            options={serviceList.map((s) => ({ value: s.id, label: `${s.name}${s.durationMinutes ? ` · ${s.durationMinutes} min` : ''}` }))}
            hint={service ? (service.durationMinutes ? `Blocks ${service.durationMinutes} minutes, with ${buffer} minutes kept free before and after.` : `This service has no duration set, so ${DEFAULT_MINUTES} minutes is used. Set it under Settings → Services.`) : undefined}
          />
        </div>

        {type === 'therapy' && chosenCase?.nextSessionDate && (
          <p className="text-sm text-plum bg-brand/15 rounded-lg px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            Therapist suggested the next session on {formatDate(chosenCase.nextSessionDate)}.
            {date !== chosenCase.nextSessionDate && (
              <button type="button" className="font-medium underline"
                onClick={() => { setDate(chosenCase.nextSessionDate); setSlotStart(''); }}>Use this date</button>
            )}
          </p>
        )}

        <DatePickerField
          label="Date"
          id="appt-date"
          value={date}
          onChange={(d) => {
            setDate(d);
            setSlotStart('');
          }}
          hint="Pick a date, then a free slot."
        />

        {(
          <div>
            <p className="block text-xs font-semibold text-ink/70 uppercase tracking-wider mb-1.5">Available slots</p>
            {!slotKey ? (
              <p className="text-sm text-plum-muted">{isOps && !effTherapist ? 'Choose a therapist' : 'Choose a service'} to see free slots.</p>
            ) : loading ? (
              <p className="text-sm text-plum-muted">Loading slots…</p>
            ) : slots.error ? (
              <p role="alert" className="text-sm text-red-700">{slots.error}</p>
            ) : slotList.length === 0 ? (
              <p className="text-sm text-plum-muted">No free slots that day. Try another date.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {slotList.map((s) => (
                  <button
                    key={s.startAt}
                    type="button"
                    aria-pressed={s.startAt === slotStart}
                    onClick={() => setSlotStart(s.startAt)}
                    className={cn(
                      'px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors',
                      s.startAt === slotStart ? 'bg-brand text-mist border-brand' : 'bg-white border-lilac text-plum-muted hover:bg-brand/10'
                    )}
                  >
                    {formatTime(s.startAt)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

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

        {slotTaken && (
          <p role="alert" className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            That time is no longer free. The available slots have been refreshed. Pick another.
          </p>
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

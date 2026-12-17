'use client';

import { useEffect, useState } from 'react';
import Field, { SelectField, TextareaField } from '@/components/ui/Field';
import DateTimeField from '@/components/ui/DateTimeField';
import DatePickerField from '@/components/ui/DatePickerField';
import { createRecordAction, updateRecordAction } from '@/lib/actions/clinicalActions';
import { buildChanges } from '@/lib/formDiff';
import { fieldErrors } from '@/lib/api/errors';
import Badge from '@/components/ui/Badge';
import { RECOMMENDED_NEXT_LABELS } from '@/lib/api/enums';
import { cn, toIsoWithOffset } from '@/lib/utils';
import { RECORD_KINDS, toParts, caseIsOpen, caseLabel, defaultCaseId, postConsultationBlock } from './recordKinds';

// The day after a 'YYYY-MM-DD' key.
function nextDay(key) {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

const identity = (fields) => Object.fromEntries(fields.map((f) => [f.key, f.key]));

// Create (record = null) or edit a consultation/assessment/session. `appointment` prefills the link and
// the times; `therapists` ([{id,name}]) is given only to the admin, who must name the recording therapist.
// `cases` are the client's cases (normalized); `caseId` is a preselected case from ?case=; `onConflict` fires on 409
// so the parent refetches the record.
export default function RecordForm({ kind, contactId, record, appointment, therapists, cases = [], caseId, readOnly, formId, onSaved, onBusy, onConflict, focusKey }) {
  const cfg = RECORD_KINDS[kind];
  const isEdit = !!record;

  const [form, setForm] = useState(() => {
    const v = { status: record?.status ?? 'scheduled' };
    for (const f of cfg.fields) {
      const saved = record?.[f.key];
      v[f.key] = f.type === 'bool' ? !!saved : saved == null ? '' : String(saved);
    }
    for (const d of cfg.dates) {
      const iso = record?.[d.key] ?? (appointment && (d.key === 'end_at' ? appointment.end_at : appointment.start_at));
      v[d.key] = toParts(iso);
    }
    v.recommended_next = record?.recommended_next ?? '';
    v.case_id = record ? '' : caseId ?? defaultCaseId(kind, cases);
    v.therapy_type = 'direct';
    v.therapist_id = therapists?.some((t) => t.id === appointment?.therapist_id) ? appointment.therapist_id : therapists?.[0]?.id ?? '';
    return v;
  });
  // The pencil on an overview page opens the form on that field.
  useEffect(() => {
    if (!focusKey) return;
    const el = document.getElementById(`${formId}-${focusKey}`);
    el?.scrollIntoView({ block: 'center' });
    el?.focus?.();
  }, [focusKey, formId]);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);

  const openCases = cases.filter(caseIsOpen);
  const chosenCase = cases.find((c) => c.id === form.case_id);
  // Consultations and assessments end with a recommendation. Once the coordinator confirms it, it is frozen
  // server-side (409); a declined one can be revised by the therapist.
  const isConsult = kind === 'consultation';
  const frozen = isConsult && isEdit && record.status === 'completed' && record.recommendation_status === 'confirmed';
  // An assessment only recommends a next step at its Review stage (4); stages 1-3 never show it.
  const hasRecommendation = kind === 'consultation'; // assessments record no recommendation; the coordinator moves the case on
  const needsRecommendation = hasRecommendation && form.status === 'completed' && !frozen;
  // A next session date exists only once the session is completed, and falls after the day it ended.
  const nextDateShown = kind === 'session' && form.status === 'completed';
  const endKey = form.end_at?.date ?? '';
  const postBlock = postConsultationBlock(chosenCase);
  const wantsPost = kind === 'session' && !isEdit && form.therapy_type === 'post_consultation' && !postBlock;

  const setField = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((p) => ({ ...p, [key]: value }));
  };

  function validate() {
    const e = {};
    for (const d of cfg.dates) if (!form[d.key].date || !form[d.key].time) e[d.key] = 'Date and time are required.';
    if (cfg.dates.length === 2 && !e.end_at && !e.start_at) {
      const s = toIsoWithOffset(form.start_at.date, form.start_at.time);
      const en = toIsoWithOffset(form.end_at.date, form.end_at.time);
      if (new Date(en) <= new Date(s)) e.end_at = 'End must be after the start.';
    }
    for (const f of cfg.fields) {
      const val = String(form[f.key] ?? '');
      if (f.limit && val.length > f.limit) e[f.key] = `Keep this under ${f.limit} characters.`;
      if (f.type === 'number' && val && (!/^\d+$/.test(val) || +val < f.min || +val > f.max)) e[f.key] = `Enter ${f.min} to ${f.max}.`;
    }
    if (nextDateShown && form.next_session_date && form.next_session_date <= endKey) e.next_session_date = 'Choose a day after the session ends.';
    if (needsRecommendation && !form.recommended_next) e.recommended_next = 'Choose the recommended next step.';
    if (!isEdit && therapists && !form.therapist_id) e.therapist_id = 'Choose the recording therapist.';
    return e;
  }

  async function submit(e) {
    e.preventDefault();
    if (readOnly) return;
    const found = validate();
    setErrors(found);
    setServerError(null);
    if (Object.keys(found).length) return;

    const flat = { ...form };
    const map = { ...identity(cfg.fields), status: 'status' };
    // Date/times are compared as instants and sent as aware ISO strings.
    const payload = buildChanges(map, flat, record, nextDateShown ? [] : ['next_session_date']);
    for (const d of cfg.dates) {
      const iso = toIsoWithOffset(form[d.key].date, form[d.key].time);
      if (!isEdit || new Date(iso).getTime() !== new Date(record[d.key]).getTime()) payload[d.key] = iso;
    }
    if (payload.duration_minutes) payload.duration_minutes = Number(payload.duration_minutes);
    if (needsRecommendation && (!isEdit || record.status !== 'completed' || form.recommended_next !== record.recommended_next)) {
      payload.recommended_next = form.recommended_next;
    }
    if (!isEdit) {
      if (form.case_id) payload.case_id = form.case_id;
      if (wantsPost) payload.source_consultation_id = chosenCase.consultationId;
      if (form.therapist_id) payload.therapist_id = form.therapist_id;
      if (appointment) payload.appointment_id = appointment.id;
      if (kind === 'session') payload.status = 'scheduled';
    } else if (Object.keys(payload).length === 0) {
      setServerError('Nothing has changed.');
      return;
    }

    onBusy?.(true);
    const res = isEdit
      ? await updateRecordAction(kind, record.id, contactId, payload)
      : await createRecordAction(kind, contactId, payload);
    onBusy?.(false);
    if (res.ok) onSaved(res.data);
    else {
      if (res.status === 409) onConflict?.();
      const mapped = res.status === 422 ? fieldErrors(res.error) : {};
      const known = Object.fromEntries(Object.entries(mapped).filter(([k]) => k in form));
      setErrors(known);
      setServerError(Object.keys(known).length && Object.keys(known).length === Object.keys(mapped).length ? null : res.error);
    }
  }

  const allStatuses = !isEdit && cfg.createStatuses ? cfg.createStatuses : cfg.statuses;
  // A session is completed from its page (Mark completed) once a note exists, so the form doesn't offer it.
  const hideCompleted = kind === 'session' && !(isEdit && record.status === 'completed');
  const statuses = hideCompleted ? allStatuses.filter((s) => s.value !== 'completed') : allStatuses;

  return (
    <form id={formId} onSubmit={submit} className="space-y-4" noValidate>
      <fieldset disabled={readOnly} className="space-y-4 min-w-0">
        {hasRecommendation && form.status === 'completed' && (
          <div className="space-y-2 rounded-lg border border-lilac/40 p-3">
            <div role="group" aria-label="Recommended next step" className="flex flex-wrap gap-2">
              {(kind === 'assessment' ? ['therapy', 'none'] : ['assessment', 'therapy', 'none']).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={form.recommended_next === v}
                  disabled={frozen || readOnly}
                  onClick={() => setForm((p) => ({ ...p, recommended_next: v }))}
                  className={cn(
                    'px-4 py-2 text-sm font-medium rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                    form.recommended_next === v ? 'bg-brand text-mist border-brand' : 'bg-white text-plum-muted border-lilac hover:bg-brand/10'
                  )}
                >
                  {RECOMMENDED_NEXT_LABELS[v]}
                </button>
              ))}
            </div>
            {errors.recommended_next && <p className="text-xs text-red-700">{errors.recommended_next}</p>}
            {!frozen && !errors.recommended_next && (
              <p className="text-xs text-plum-muted">Required to complete {cfg.title.toLowerCase()}. The coordinator confirms it before the next step is booked.</p>
            )}
            {isEdit && record.status === 'completed' && (
              <p className="text-xs text-plum-muted flex items-center gap-2 flex-wrap">
                Recommendation <Badge status={record.recommendation_status ?? 'pending'} />
                {frozen
                  ? 'The coordinator confirmed this, so the recommendation can no longer be changed.'
                  : record.recommendation_status === 'declined'
                    ? 'The coordinator declined this. Choose a different next step and save.'
                    : 'Awaiting the coordinator’s confirmation.'}
              </p>
            )}
            {!frozen && <p className="text-xs text-plum-muted">Completing this closes its linked appointment.</p>}
          </div>
        )}
        {appointment && !isEdit && (
          <p className="text-xs text-plum-muted bg-lilac-soft/50 rounded-lg px-3 py-2">Linked to the selected appointment.</p>
        )}
        {!isEdit && therapists && !appointment && (
          <SelectField label="Recording therapist" id={`${formId}-therapist`} value={form.therapist_id}
            onChange={setField('therapist_id')} error={errors.therapist_id} placeholder="Choose a therapist"
            options={therapists.map((t) => ({ value: t.id, label: t.name }))}
            hint={therapists.length === 0 ? 'No therapist is assigned to this client yet.' : undefined} />
        )}
        {!isEdit && (
          openCases.length > 0 ? (
            <SelectField label="Case (optional)" id={`${formId}-case`} value={form.case_id} onChange={setField('case_id')}
              error={errors.case_id} placeholder="Not linked to a case"
              options={openCases.map((c) => ({ value: c.id, label: caseLabel(c) }))} />
          ) : (
            <p className="text-xs text-plum-muted">This client has no open case, so this record won’t be linked to one.</p>
          )
        )}
        {isEdit && record.case_id && (
          <p className="text-xs text-plum-muted bg-lilac-soft/50 rounded-lg px-3 py-2">
            Linked case: {cases.find((c) => c.id === record.case_id) ? caseLabel(cases.find((c) => c.id === record.case_id)) : 'yes'}
          </p>
        )}
        {kind === 'session' && (
          <div className="space-y-1">
            {isEdit ? (
              <p className="text-sm text-ink flex items-center gap-2">Therapy type <Badge status={record.therapy_type ?? 'direct'} /></p>
            ) : (
              <SelectField label="Therapy type" id={`${formId}-therapy-type`} value={postBlock ? 'direct' : form.therapy_type}
                onChange={setField('therapy_type')} error={errors.source_consultation_id}
                options={[
                  { value: 'direct', label: 'Direct therapy' },
                  ...(postBlock ? [] : [{ value: 'post_consultation', label: 'Post-consultation therapy' }]),
                ]}
                hint={postBlock ? `Post-consultation therapy is unavailable. ${postBlock}` : undefined} />
            )}
          </div>
        )}
        {cfg.dates.map((d) => (
          <DateTimeField key={d.key} label={d.label} id={`${formId}-${d.key}`} required
            date={form[d.key].date} time={form[d.key].time} error={errors[d.key]}
            onChange={(v) => setForm((p) => ({ ...p, [d.key]: v }))} />
        ))}
        <SelectField label="Status" id={`${formId}-status`} value={form.status} onChange={setField('status')} options={statuses} />
        {cfg.fields.filter((f) => f.key !== 'next_session_date' || nextDateShown).map((f) => {
          const id = `${formId}-${f.key}`;
          if (f.type === 'textarea') {
            return <TextareaField key={f.key} label={f.label} id={id} rows={f.rows ?? 3} value={form[f.key]} onChange={setField(f.key)} error={errors[f.key]} />;
          }
          if (f.type === 'select') {
            const extra = form[f.key] && !f.options.some((o) => o.value === form[f.key]) ? [{ value: form[f.key], label: form[f.key] }] : [];
            return <SelectField key={f.key} label={f.label} id={id} value={form[f.key]} onChange={setField(f.key)} error={errors[f.key]}
              placeholder="Choose a type" options={[...f.options, ...extra]} />;
          }
          if (f.type === 'bool') {
            return (
              <label key={f.key} className="flex items-center gap-2 text-sm text-ink">
                <input type="checkbox" checked={form[f.key]} onChange={setField(f.key)} className="h-4 w-4 accent-plum" />
                {f.label}
              </label>
            );
          }
          if (f.type === 'date') {
            return <DatePickerField key={f.key} label={f.label} id={id} value={form[f.key]} error={errors[f.key]}
              minDate={f.key === 'next_session_date' && endKey ? nextDay(endKey) : undefined}
              onChange={(v) => setForm((p) => ({ ...p, [f.key]: v }))} />;
          }
          return (
            <Field key={f.key} label={f.label} id={id} value={form[f.key]} onChange={setField(f.key)} error={errors[f.key]}
              type={f.type === 'number' ? 'text' : f.type} inputMode={f.type === 'number' ? 'numeric' : undefined} />
          );
        })}
      </fieldset>
      {serverError && <p role="alert" className="text-sm text-red-700">{serverError}</p>}
      {readOnly && <p className="text-xs text-plum-muted italic">This record is read-only.</p>}
    </form>
  );
}

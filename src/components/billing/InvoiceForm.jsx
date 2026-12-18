'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import Button from '@/components/ui/Button';
import Field, { SelectField, TextareaField } from '@/components/ui/Field';
import SearchSelectField from '@/components/ui/SearchSelect';
import DatePickerField from '@/components/ui/DatePickerField';
import { createInvoiceAction, getClientCasesAction } from '@/lib/actions/billingActions';
import { fieldErrors } from '@/lib/api/errors';
import { CASE_STAGE_LABELS, PATHWAY_LABELS } from '@/lib/api/enums';
import { coverageText } from '@/lib/billingConstants';
import { addMoney, formatCurrency } from '@/lib/utils';

const MAX_LINES = 50;
const CATEGORY_LABELS = { consultation: 'Consultation', assessment: 'Assessment', therapy: 'Therapy' };

let nextKey = 1;
const blankLine = () => ({ key: nextKey++, serviceId: '', description: '', quantity: '1' });

// Estimate only: the API computes the authoritative totals when the invoice is saved.
function lineTotals(line, service) {
  if (!service) return { net: 0, tax: 0 };
  const qty = Math.max(1, parseInt(line.quantity, 10) || 1);
  const net = Math.round(Number(service.price) * qty * 100) / 100;
  const tax = Math.round(net * Number(service.taxRate)) / 100;
  return { net, tax };
}

const ROLE_NAMES = { admin: 'Admin', consultant: 'Consultant', specialist: 'Specialist', fellow: 'Fellow' };

export default function InvoiceForm({ clients, services, therapists, assigned, initialContactId, initialCaseId = '', initialStep = '', billers = [], canBillAssessment = true }) {
  const router = useRouter();
  const isAdmin = !!therapists;
  const [contactId, setContactId] = useState(clients.some((c) => c.id === initialContactId) ? initialContactId : '');
  const [therapistId, setTherapistId] = useState('');
  const [caseId, setCaseId] = useState(initialCaseId);
  const [cases, setCases] = useState({ key: null, list: [] });
  const [dueDate, setDueDate] = useState('');
  const [discount, setDiscount] = useState('');
  const [notes, setNotes] = useState('');
  // Coming from a case ("Create invoice"), the first line starts on a service for the step that is due.
  const [lines, setLines] = useState(() => {
    const first = initialStep ? services.find((s) => s.category === initialStep) : null;
    return [first ? { ...blankLine(), serviceId: first.id, description: first.name } : blankLine()];
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);

  const serviceById = useMemo(() => Object.fromEntries(services.map((s) => [s.id, s])), [services]);

  const clientOptions = useMemo(
    () => clients.map((c) => ({ value: c.id, label: c.name, hint: c.email })),
    [clients]
  );

  // A consultation is issued by the admin or a consultant; anything else by an assigned clinician. The admin
  // can issue for any client, so is always offered.
  const hasConsultation = lines.some((l) => serviceById[l.serviceId]?.category === 'consultation');
  const therapistOptions = useMemo(() => {
    if (!therapists) return [];
    const ids = contactId ? assigned[contactId] : null;
    return therapists
      .filter((t) => t.role === 'admin' || !ids || ids.includes(t.id))
      .filter((t) => !hasConsultation || t.role === 'admin' || t.role === 'consultant');
  }, [therapists, assigned, contactId, hasConsultation]);

  // The linked case's assigned person is preselected, else the only option.
  const caseTherapist = (cases.key === contactId ? cases.list : []).find((c) => c.id === caseId)?.therapistId || '';
  const effectiveTherapist = therapistOptions.some((t) => t.id === therapistId)
    ? therapistId
    : therapistOptions.some((t) => t.id === caseTherapist) ? caseTherapist
    : therapistOptions.length === 1 ? therapistOptions[0].id : '';

  // Assessments are billed under a consultant or the admin (the case's assessment coordinator), not whoever handles them.
  // An assessment case bills assessments from the start (before any service is picked), unless another kind of service is chosen.
  const chosenCase = cases.list.find((c) => c.id === caseId);
  const hasAssessment = lines.some((l) => serviceById[l.serviceId]?.category === 'assessment')
    || (chosenCase?.pathway === 'assessment' && !lines.some((l) => l.serviceId && serviceById[l.serviceId]?.category !== 'assessment'));
  const caseBiller = chosenCase?.assessmentCoordinatorId || '';
  const effectiveBiller = caseBiller;

  // The client's open cases, so this invoice can say which case step it bills.
  useEffect(() => {
    if (!contactId) return undefined;
    let stale = false;
    getClientCasesAction(contactId).then((res) => {
      if (!stale) setCases({ key: contactId, list: res.ok ? res.data : [] });
    });
    return () => { stale = true; };
  }, [contactId]);
  const caseList = cases.key === contactId ? cases.list : [];
  const caseOptions = caseList.map((c) => ({
    value: c.id,
    label: `${PATHWAY_LABELS[c.pathway] ?? c.pathway} case · ${CASE_STAGE_LABELS[c.stage] ?? c.stage}`,
  }));
  const serviceOptions = services;
  // What this invoice will let the case book once it is paid: each line's quantity x the bookings its service covers.
  const covers = useMemo(() => {
    const out = {};
    for (const l of lines) {
      const svc = serviceById[l.serviceId];
      if (svc) out[svc.category] = (out[svc.category] ?? 0) + (Math.max(1, parseInt(l.quantity, 10) || 1) * (svc.category === 'assessment' ? 1 : svc.unitsIncluded || 1));
    }
    return out;
  }, [lines, serviceById]);
  const coverText = coverageText(covers);
  const pickCase = (id) => setCaseId(id);

  const changeClient = (id) => {
    if (id === contactId) return;
    setContactId(id);
    setCaseId('');
    setServerError(null);
    setErrors((p) => ({ ...p, contact: undefined }));
  };
  const addLine = () => setLines((ls) => (ls.length >= MAX_LINES ? ls : [...ls, blankLine()]));

  const totals = useMemo(() => {
    let subtotal = 0;
    let tax = 0;
    for (const l of lines) {
      const t = lineTotals(l, serviceById[l.serviceId]);
      subtotal = addMoney(subtotal, t.net);
      tax = addMoney(tax, t.tax);
    }
    const gross = addMoney(subtotal, tax);
    const disc = Number(discount) > 0 ? Number(discount) : 0;
    return { subtotal, tax, discount: disc, total: Math.round((gross - disc) * 100) / 100 };
  }, [lines, discount, serviceById]);

  const setLine = (key, patch) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  function pickService(key, serviceId) {
    // The service name pre-fills the description; the user can then adjust it.
    setLine(key, { serviceId, description: serviceById[serviceId]?.name ?? '' });
  }

  function validate() {
    const e = {};
    if (!contactId) e.contact = 'Choose a client.';
    if (hasAssessment && !canBillAssessment) e.lines = 'Only a consultant or the admin can bill an assessment.';
    else if (hasAssessment && isAdmin && !effectiveBiller) e.biller = !caseId ? 'Choose the case this assessment belongs to.' : 'This case has no assessment coordinator yet. Choose one on the case first.';
    else if (!hasAssessment && isAdmin && !effectiveTherapist) e.therapist = hasConsultation ? 'Choose the consultant (or admin) this invoice is issued by.' : 'Choose the therapist this invoice is issued by.';
    if (discount !== '' && !/^\d{1,10}(\.\d{1,2})?$/.test(discount)) e.discount = 'Enter an amount with up to 2 decimals.';
    if (lines.length === 0) e.lines = 'Add at least one line item.';
    lines.forEach((l) => {
      const le = {};
      if (!l.serviceId) le.service = 'Choose a service.';
      const q = Number(l.quantity);
      if (!Number.isInteger(q) || q < 1 || q > 1000) le.quantity = '1 to 1000.';
      if (Object.keys(le).length) e[`line${l.key}`] = le;
    });
    return e;
  }

  async function submit(ev) {
    ev.preventDefault();
    setServerError(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = {
      contact_id: contactId,
      items: lines.map((l) => {
        const item = { service_id: l.serviceId, quantity: Number(l.quantity) };
        const desc = l.description.trim();
        if (desc && desc !== serviceById[l.serviceId]?.name) item.description = desc;
        return item;
      }),
    };
    if (caseId) payload.case_id = caseId;
    if (isAdmin) payload.therapist_id = hasAssessment ? effectiveBiller : effectiveTherapist;
    if (dueDate) payload.due_date = dueDate;
    if (discount !== '' && Number(discount) > 0) payload.discount_amount = discount;
    if (notes.trim()) payload.notes = notes.trim();

    setSaving(true);
    const res = await createInvoiceAction(payload);
    setSaving(false);
    if (!res.ok) {
      if (res.status === 409) {
        setServerError('That record has already been billed.');
      } else if (res.status === 422) {
        const fe = fieldErrors(res.error);
        const next = {};
        if (fe.contact_id) next.contact = fe.contact_id;
        if (fe.therapist_id) next.therapist = fe.therapist_id;
        if (fe.discount_amount) next.discount = fe.discount_amount;
        lines.forEach((l, i) => {
          const le = {};
          if (fe[`items.${i}.service_id`]) le.service = fe[`items.${i}.service_id`];
          if (fe[`items.${i}.quantity`]) le.quantity = fe[`items.${i}.quantity`];
          if (Object.keys(le).length) next[`line${l.key}`] = le;
        });
        setErrors(next);
        setServerError(Object.keys(next).length ? 'Please fix the highlighted fields.' : res.error);
      } else {
        setServerError(res.error);
      }
      return;
    }
    router.push(`/invoices/${res.data.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <Section title="Client">
        <SearchSelectField label="Client *" id="client" value={contactId} error={errors.contact}
          placeholder="Search by name or email" options={clientOptions} onChange={changeClient} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SelectField label="Case" id="case" value={caseId} placeholder={contactId ? (caseOptions.length ? 'Not linked to a case' : 'No open case for this client') : 'Choose a client first'}
            onChange={(e) => pickCase(e.target.value)} options={caseOptions}
            hint="Once this invoice is paid or waived, the case can book exactly what its lines cover." />
        </div>
        {caseId && coverText && (
          <p className="rounded-lg bg-brand/15 px-3 py-2 text-sm text-plum">This invoice covers: {coverText}.</p>
        )}
        {!caseId && coverText && (
          <p className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-800">
            Not linked to a case, so paying this invoice won&apos;t unlock any booking. Choose the case to link it.
          </p>
        )}
        {hasAssessment && isAdmin && caseId && caseBiller && (
          <p className="text-sm text-ink">
            <span className="font-medium">Billed under:</span> {billers.find((b) => b.id === caseBiller)?.name ?? 'the case\u2019s assessment coordinator'}
            <span className="block text-xs text-plum-muted mt-0.5">Assessments are always issued under the case&apos;s assessment coordinator.</span>
          </p>
        )}
        {hasAssessment && isAdmin && !(caseId && caseBiller) && (
          <p role={errors.biller ? 'alert' : undefined} className={`text-sm ${errors.biller ? 'text-red-700' : 'text-plum-muted'}`}>
            <span className="font-medium text-ink">Billed under:</span>{' '}
            {!caseId ? 'Choose the case to see the assessment coordinator this is billed under.' : (
              <>No assessment coordinator is assigned to this case yet. <Link href={`/cases/${caseId}`} className="text-brand underline">Choose one on the case</Link>, then come back.</>
            )}
            {errors.biller && <span className="block mt-0.5">{errors.biller}</span>}
          </p>
        )}
        {isAdmin && !hasAssessment && (
          <SelectField label={hasConsultation ? 'Consultant *' : 'Therapist *'} id="therapist" value={effectiveTherapist} error={errors.therapist}
            placeholder={therapistOptions.length ? `Select a ${hasConsultation ? 'consultant' : 'therapist'}` : `No ${hasConsultation ? 'consultant' : 'therapist'} assigned to this client`}
            onChange={(e) => { setTherapistId(e.target.value); setErrors((p) => ({ ...p, therapist: undefined })); }}
            options={therapistOptions.map((t) => ({ value: t.id, label: `${t.name}${ROLE_NAMES[t.role] ? ` \u00b7 ${ROLE_NAMES[t.role]}` : ''}` }))}
            hint={hasConsultation ? 'Consultations are issued by the admin or an assigned consultant.' : 'The admin, or a therapist actively assigned to the client.'} />
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <DatePickerField label="Due date" id="due" value={dueDate} onChange={setDueDate} disablePast />
          <Field label="Discount (INR)" id="discount" inputMode="decimal" value={discount} error={errors.discount}
            hint={totals.discount > addMoney(totals.subtotal, totals.tax) ? "Warning: this looks higher than the invoice total; the server will check it on save." : undefined}
            onChange={(e) => { setDiscount(e.target.value); setErrors((p) => ({ ...p, discount: undefined })); }} />
        </div>
        <TextareaField label="Notes" id="notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Section>

      <Section title="Line items">
        {errors.lines && <p role="alert" className="text-sm text-red-700">{errors.lines}</p>}
        {lines.map((l, idx) => {
          const le = errors[`line${l.key}`] ?? {};
          const svc = serviceById[l.serviceId];
          const t = lineTotals(l, svc);
          return (
            <div key={l.key} className="rounded-lg border border-lilac/40 p-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink/60">Item {idx + 1}</p>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_6rem] gap-3">
                <SelectField label="Service *" id={`svc-${l.key}`} value={l.serviceId} error={le.service} placeholder="Select a service"
                  onChange={(e) => pickService(l.key, e.target.value)}
                  options={serviceOptions.map((s) => ({ value: s.id, label: `${s.name} (${formatCurrency(s.price)})${s.category ? ` · ${CATEGORY_LABELS[s.category] ?? s.category}` : ''}` }))} />
                <Field label="Qty" id={`qty-${l.key}`} inputMode="numeric" value={l.quantity} error={le.quantity}
                  onChange={(e) => setLine(l.key, { quantity: e.target.value })} />
              </div>
              <Field label="Description" id={`desc-${l.key}`} value={l.description} maxLength={500}
                onChange={(e) => setLine(l.key, { description: e.target.value })} />
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-plum-muted">
                  {svc ? `${formatCurrency(t.net)} + ${Number(svc.taxRate)}% tax (${formatCurrency(t.tax)})` : 'Pick a service to see the price.'}
                </p>
                <Button type="button" size="sm" variant="ghost" aria-label={`Remove item ${idx + 1}`} disabled={lines.length === 1}
                  onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}>
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </Button>
              </div>
            </div>
          );
        })}
        <Button type="button" variant="secondary" onClick={addLine} disabled={lines.length >= MAX_LINES}>
          <Plus className="w-4 h-4" /> Add line item
        </Button>
      </Section>

      <Section title="Estimated totals">
        <dl className="text-sm space-y-1.5 max-w-xs ml-auto">
          <Row label="Subtotal" value={formatCurrency(totals.subtotal)} />
          <Row label="Tax" value={formatCurrency(totals.tax)} />
          <Row label="Discount" value={`- ${formatCurrency(totals.discount)}`} />
          <Row label="Total" value={formatCurrency(Math.max(0, totals.total))} strong />
        </dl>
        <p className="text-xs text-plum-muted">The server calculates the final amounts when the draft is saved.</p>
      </Section>

      {serverError && (
        <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{serverError}</p>
      )}
      <div className="flex gap-3">
        <Link href="/invoices"><Button type="button" variant="ghost">Cancel</Button></Link>
        <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Create draft'}</Button>
      </div>
    </form>
  );
}

function Row({ label, value, strong }) {
  return (
    <div className={`flex justify-between ${strong ? 'font-semibold text-ink border-t border-lilac/40 pt-2' : 'text-plum-muted'}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="bg-white rounded-xl border border-lilac/30 p-4 sm:p-6 space-y-4">
      <h3 className="t-card-title">{title}</h3>
      {children}
    </section>
  );
}

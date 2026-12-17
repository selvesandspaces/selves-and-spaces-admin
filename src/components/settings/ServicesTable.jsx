'use client';

import { useState } from 'react';
import { Plus, Pencil, PowerOff } from 'lucide-react';
import DataTable from '@/components/ui/DataTable';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Modal from '@/components/ui/Modal';
import Field, { SelectField, TextareaField } from '@/components/ui/Field';
import { SERVICE_CATEGORIES } from '@/lib/billingConstants';
import { createServiceAction, updateServiceAction, deactivateServiceAction } from '@/lib/actions/billingActions';
import { formatCurrency, cn } from '@/lib/utils';

const label = (c) => SERVICE_CATEGORIES.find((x) => x.value === c)?.label ?? c;

export default function ServicesTable({ services }) {
  const [editing, setEditing] = useState(null); // service, or {} for a new one
  const [target, setTarget] = useState(null); // service awaiting deactivation
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const rows = services.map((s) => ({
    id: s.id,
    name: s.name,
    category: s.category,
    categoryLabel: label(s.category),
    price: s.price,
    tax: `${Number(s.taxRate)}%`,
    duration: s.durationMinutes ? `${s.durationMinutes} min` : '—',
    buffer: `${s.bufferMinutes ?? 15} min`,
    bookings: s.category === 'assessment' ? 'Whole plan' : s.unitsIncluded,
    status: s.status,
    service: s,
  }));
  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'categoryLabel', label: 'Category', sortable: true, hideBelow: 'sm' },
    { key: 'price', label: 'Price', type: 'money', sortable: true, align: 'right' },
    { key: 'tax', label: 'Tax', align: 'right', hideBelow: 'md' },
    { key: 'duration', label: 'Duration', align: 'right', hideBelow: 'md' },
    { key: 'buffer', label: 'Buffer', align: 'right', hideBelow: 'lg' },
    { key: 'bookings', label: 'Bookings', align: 'right', hideBelow: 'lg' },
    { key: 'status', label: 'Status', type: 'badge', sortable: true },
    {
      key: 'actions', label: '', noExport: true, align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" onClick={() => setEditing(row.service)} aria-label={`Edit ${row.name}`}>
            <Pencil className="w-3.5 h-3.5" />
          </Button>
          {row.status === 'active' && (
            <Button size="sm" variant="ghost" onClick={() => { setError(null); setTarget(row.service); }} aria-label={`Deactivate ${row.name}`}>
              <PowerOff className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  async function deactivate() {
    setBusy(true);
    setError(null);
    const res = await deactivateServiceAction(target.id);
    setBusy(false);
    if (res.ok) setTarget(null);
    else setError(res.error);
  }

  return (
    <>
      <DataTable
        rows={rows}
        columns={columns}
        searchKeys={['name', 'categoryLabel']}
        views={{ key: 'category', options: SERVICE_CATEGORIES.map((c) => ({ value: c.value, label: c.label })) }}
        filters={[{ key: 'status', label: 'Status', options: [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }] }]}
        defaultFilters={{ status: 'active' }}
        selectable={false}
        searchPlaceholder="Search services…"
        exportName="services"
        actions={<Button onClick={() => setEditing({})}><Plus className="w-4 h-4" /> Add service</Button>}
        emptyMessage="No services yet. Add one to start invoicing."
        noMatchMessage="No services match your search or filters."
      />

      {editing && <ServiceDialog service={editing} onClose={() => setEditing(null)} />}

      <ConfirmDialog
        open={!!target}
        title="Deactivate service?"
        confirmLabel="Deactivate"
        danger
        busy={busy}
        error={error}
        onConfirm={deactivate}
        onCancel={() => setTarget(null)}
      >
        {target?.name} will no longer be offered on new invoices. Existing invoices keep it, and you can reactivate it by editing.
      </ConfirmDialog>
    </>
  );
}

function ServiceDialog({ service, onClose }) {
  const open = !!service;
  const isEdit = !!service?.id;
  const [form, setForm] = useState(() => ({
    name: service?.name ?? '',
    category: service?.category ?? 'consultation',
    description: service?.description ?? '',
    price: service?.price ?? '',
    taxRate: service?.taxRate ?? '0',
    duration: service?.durationMinutes ? String(service.durationMinutes) : '',
    buffer: String(service?.bufferMinutes ?? 15),
    units: String(service?.unitsIncluded ?? 1),
    status: service?.status ?? 'active',
  }));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);

  const set = (f) => (e) => {
    setForm((p) => ({ ...p, [f]: e.target.value }));
    setErrors((p) => ({ ...p, [f]: undefined }));
  };

  // An assessment service is always one unit: paying for it unlocks the case's whole assessment plan, so it has no booking count.
  const isAssessment = form.category === 'assessment';

  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required.';
    if (form.price === '' || !/^\d{1,10}(\.\d{1,2})?$/.test(form.price)) e.price = 'Enter an amount with up to 2 decimals.';
    const tax = Number(form.taxRate);
    if (form.taxRate === '' || Number.isNaN(tax) || tax < 0 || tax > 100) e.taxRate = 'Enter a rate from 0 to 100.';
    if (form.duration && !(Number.isInteger(Number(form.duration)) && Number(form.duration) >= 1 && Number(form.duration) <= 480))
      e.duration = 'Enter 1 to 480 minutes.';
    if (!(Number.isInteger(Number(form.buffer)) && Number(form.buffer) >= 0 && Number(form.buffer) <= 120)) e.buffer = 'Enter 0 to 120 minutes.';
    if (!isAssessment && !(Number.isInteger(Number(form.units)) && Number(form.units) >= 1 && Number(form.units) <= 100)) e.units = 'Enter 1 to 100.';
    return e;
  }

  async function submit(ev) {
    ev.preventDefault();
    setServerError(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = {
      name: form.name.trim(),
      category: form.category,
      default_price: form.price,
      tax_rate: form.taxRate,
      units_included: isAssessment ? 1 : Number(form.units),
      buffer_minutes: Number(form.buffer),
    };
    if (form.description.trim()) payload.description = form.description.trim();
    if (form.duration) payload.duration_minutes = Number(form.duration);
    if (isEdit) payload.status = form.status;

    setSaving(true);
    const res = isEdit ? await updateServiceAction(service.id, payload) : await createServiceAction(payload);
    setSaving(false);
    if (res.ok) onClose();
    else setServerError(res.error);
  }

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title={isEdit ? 'Edit service' : 'Add service'}
      footer={
        <>
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" form="service-form" disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
        </>
      }
    >
      <form id="service-form" onSubmit={submit} noValidate className="space-y-4 pt-1">
        <Field label="Name *" id="svc-name" value={form.name} onChange={set('name')} error={errors.name} maxLength={200} />
        <SelectField label="Category" id="svc-category" value={form.category} onChange={set('category')} options={SERVICE_CATEGORIES} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Default price (INR) *" id="svc-price" inputMode="decimal" value={form.price} onChange={set('price')} error={errors.price} />
          <Field label="Tax rate (%)" id="svc-tax" inputMode="decimal" value={form.taxRate} onChange={set('taxRate')} error={errors.taxRate} />
          <Field label="Duration (minutes)" id="svc-duration" inputMode="numeric" value={form.duration} onChange={set('duration')} error={errors.duration} />
          <Field label="Buffer (minutes)" id="svc-buffer" inputMode="numeric" value={form.buffer} onChange={set('buffer')} error={errors.buffer}
            hint="Free time kept before and after, so slots never sit back to back." />
          {isAssessment ? (
            <p className="self-end rounded-lg bg-brand/15 px-3 py-2 text-sm text-plum">
              One unit covers the whole assessment plan. How many assessments a client needs is set on their case.
            </p>
          ) : (
            <Field label="Bookings included" id="svc-units" inputMode="numeric" value={form.units} onChange={set('units')} error={errors.units}
              hint="How many bookings one unit covers: 1 for a single session or consultation, 4 for a 4-session package." />
          )}
          {isEdit && (
            <SelectField label="Status" id="svc-status" value={form.status} onChange={set('status')}
              options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} />
          )}
        </div>
        <TextareaField label="Description" id="svc-desc" rows={3} value={form.description} onChange={set('description')} />
        {isEdit && <p className="text-xs text-plum-muted">A saved description or duration can be changed but not removed.</p>}
        {serverError && (
          <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{serverError}</p>
        )}
      </form>
    </Modal>
  );
}

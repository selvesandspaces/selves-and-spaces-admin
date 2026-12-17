'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Mail, Phone, MessageCircle, Clock, Pencil, User, UserRoundCheck, Workflow, Megaphone, NotebookText, Flag } from 'lucide-react';
import Avatar from '@/components/ui/Avatar';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Field, { SelectField, TextareaField } from '@/components/ui/Field';
import OpenCaseModal from '@/components/cases/OpenCaseModal';
import { updateLeadAction } from '@/lib/actions/leadActions';
import { buildChanges } from '@/lib/formDiff';
import { API_FIELDS, COMMUNICATION as COMM_OPTIONS, STATUSES, sourceOptionsFor, validateLead } from './leadFields';
import { can } from '@/lib/access';
import { LEAD_SOURCE_LABELS } from '@/lib/api/enums';
import { formatDate } from '@/lib/utils';

const COMMUNICATION = { email: 'Email', phone: 'Phone', whatsapp: 'WhatsApp' };

function InfoRow({ icon: Icon, label, value }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 bg-lilac-soft rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon className="w-3.5 h-3.5 text-plum-muted" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-plum-muted font-medium uppercase tracking-wider">{label}</p>
        <p className="text-sm text-ink mt-0.5 break-words whitespace-pre-line">{value}</p>
      </div>
    </div>
  );
}

function Card({ title, children, empty, wide, onEdit, editing }) {
  return (
    <div className={`bg-white rounded-xl border border-lilac/30 p-5 space-y-4 ${wide ? 'md:col-span-2' : ''}`}>
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-plum-muted uppercase tracking-wider">{title}</h3>
        {onEdit && !editing && (
          <button type="button" onClick={onEdit} aria-label={`Edit ${title}`} title={`Edit ${title}`}
            className="p-1.5 -m-1.5 rounded-lg text-plum-muted hover:text-ink hover:bg-lilac-soft/60 transition-colors">
            <Pencil className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      {children || <p className="text-sm text-plum-muted italic">{empty}</p>}
    </div>
  );
}

export default function LeadDetail({ lead, managerName, roles = [] }) {
  const router = useRouter();
  const [triaging, setTriaging] = useState(false);
  const [editing, setEditing] = useState(null); // 'contact' | 'qualification' | 'enquiry' | 'notes'
  const [form, setForm] = useState(lead);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState(null);
  const canTriage = can(roles, 'casesManage');
  const converted = lead.status === 'converted';
  const disqualified = lead.status === 'disqualified';
  const startEdit = (card) => { setForm(lead); setErrors({}); setServerError(null); setEditing(card); };
  const cancelEdit = () => setEditing(null);
  const set = (field) => (e) => {
    setForm((p) => ({ ...p, [field]: e.target.value }));
    setErrors((p) => ({ ...p, [field]: undefined }));
  };
  async function save(fields) {
    setServerError(null);
    const found = validateLead(form, lead, fields);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const skip = Object.keys(API_FIELDS).filter((f) => !fields.includes(f) || (f === 'disqualificationReason' && form.status !== 'disqualified'));
    const payload = buildChanges(API_FIELDS, form, lead, skip);
    if (Object.keys(payload).length === 0) { setEditing(null); return; }
    setSaving(true);
    const res = await updateLeadAction(lead.id, payload);
    setSaving(false);
    if (!res.ok) { setServerError(res.error); return; }
    setEditing(null);
    router.refresh();
  }
  const hint = converted
    ? 'Already converted to a client.'
    : disqualified
      ? 'Disqualified leads cannot be triaged. Change the status first.'
      : lead.status === 'new'
        ? 'Contact the lead and update the status before triaging.'
        : '';

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      >

      <div className="px-4 sm:px-8 pt-4 flex items-start gap-5 flex-wrap">
        <Avatar name={lead.name} size="xl" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="t-page-title">{lead.name}</h2>
            <Badge status={lead.status} />
          </div>
          <p className="text-sm text-plum-muted mt-1">
            Enquired {formatDate(lead.createdAt)}
            {lead.source ? ` · via ${LEAD_SOURCE_LABELS[lead.source] ?? lead.source}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canTriage && (
            <Button variant="primary" onClick={() => setTriaging(true)} disabled={!!hint} title={hint || undefined}>
              <Workflow className="w-4 h-4" /> Triage
            </Button>
          )}
          {converted && lead.convertedContactId && (
            <Link href={`/clients/${lead.convertedContactId}`}
              className="inline-flex items-center px-3 py-1.5 text-sm font-medium rounded-lg bg-brand/15 text-brand border border-brand/30 hover:bg-brand-dark/25 transition-colors">
              View client →
            </Link>
          )}
          <Link href={`/leads/${lead.id}/edit`}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg border border-lilac/50 text-plum-muted hover:bg-lilac-soft/50 transition-colors">
            <Pencil className="w-3.5 h-3.5" /> Edit
          </Link>
        </div>
        {canTriage && hint && <p className="w-full text-xs text-plum-muted">{hint}</p>}
      </div>

      <div className="px-8 py-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Contact" empty="No contact details." onEdit={() => startEdit('contact')} editing={editing === 'contact'}>
          {editing === 'contact' ? (
            <EditBody onSave={() => save(['name', 'email', 'phone', 'preferredCommunication', 'preferredTime'])} onCancel={cancelEdit} saving={saving} error={serverError}>
              <Field label="Full name *" id="name" value={form.name} onChange={set('name')} error={errors.name} maxLength={200} />
              <Field label="Email" id="email" type="email" value={form.email} onChange={set('email')} error={errors.email} />
              <Field label="Phone" id="phone" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} placeholder="+91 98765 43210" />
              <SelectField label="Preferred communication" id="preferredCommunication" value={form.preferredCommunication}
                onChange={set('preferredCommunication')} options={COMM_OPTIONS} placeholder="No preference" error={errors.preferredCommunication} />
              <Field label="Preferred time" id="preferredTime" value={form.preferredTime} onChange={set('preferredTime')} error={errors.preferredTime} placeholder="e.g. weekday evenings" />
            </EditBody>
          ) : (
            <>
              <InfoRow icon={User} label="Name" value={lead.name} />
              <InfoRow icon={Mail} label="Email" value={lead.email} />
              <InfoRow icon={Phone} label="Phone" value={lead.phone} />
              <InfoRow icon={MessageCircle} label="Prefers" value={COMMUNICATION[lead.preferredCommunication]} />
              <InfoRow icon={Clock} label="Best time" value={lead.preferredTime} />
            </>
          )}
        </Card>

        <Card title="Qualification" onEdit={converted ? undefined : () => startEdit('qualification')} editing={editing === 'qualification'}>
          {editing === 'qualification' ? (
            <EditBody onSave={() => save(['status'])} onCancel={cancelEdit} saving={saving} error={serverError}>
              <SelectField label="Status" id="status" value={form.status} onChange={set('status')} options={STATUSES} />
              {form.status === 'disqualified' && (
                <TextareaField label="Reason for disqualifying *" id="disqualificationReason" rows={2}
                  value={form.disqualificationReason} onChange={set('disqualificationReason')} error={errors.disqualificationReason} />
              )}
            </EditBody>
          ) : (
            <>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-lilac-soft rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Flag className="w-3.5 h-3.5 text-plum-muted" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-plum-muted font-medium uppercase tracking-wider">Status</p>
                  <div className="mt-1"><Badge status={lead.status} /></div>
                </div>
              </div>
              <InfoRow icon={UserRoundCheck} label="Assigned coordinator" value={managerName || 'Unassigned'} />
              {lead.status === 'disqualified' && (
                <InfoRow icon={NotebookText} label="Reason disqualified" value={lead.disqualificationReason} />
              )}
            </>
          )}
        </Card>

        <Card title="Enquiry message" empty="No enquiry recorded." wide onEdit={() => startEdit('enquiry')} editing={editing === 'enquiry'}>
          {editing === 'enquiry' ? (
            <EditBody onSave={() => save(['source', 'serviceInterest', 'enquiry'])} onCancel={cancelEdit} saving={saving} error={serverError}>
              <SelectField label="Source" id="source" value={form.source} onChange={set('source')}
                options={sourceOptionsFor(lead.source)} placeholder="Select source" error={errors.source} />
              <Field label="Service of interest" id="serviceInterest" value={form.serviceInterest} onChange={set('serviceInterest')} error={errors.serviceInterest} />
              <TextareaField label="Enquiry message" id="enquiry" rows={4} value={form.enquiry} onChange={set('enquiry')} error={errors.enquiry} />
            </EditBody>
          ) : (lead.serviceInterest || lead.enquiry) ? (
            <>
              <InfoRow icon={Megaphone} label="Service of interest" value={lead.serviceInterest} />
              <InfoRow icon={NotebookText} label="Enquiry message" value={lead.enquiry} />
            </>
          ) : null}
        </Card>

        <Card title="Notes" empty="No notes." wide onEdit={() => startEdit('notes')} editing={editing === 'notes'}>
          {editing === 'notes' ? (
            <EditBody onSave={() => save(['notes'])} onCancel={cancelEdit} saving={saving} error={serverError}>
              <TextareaField label="Notes" id="notes" rows={3} value={form.notes} onChange={set('notes')} error={errors.notes} />
            </EditBody>
          ) : lead.notes ? <InfoRow icon={NotebookText} label="Notes" value={lead.notes} /> : null}
        </Card>
      </div>

      <OpenCaseModal key={String(triaging)} open={triaging} onClose={() => setTriaging(false)}
        title={`Triage ${lead.name}`} target={{ leadId: lead.id }}>
        Opening a case converts this lead into a client and starts their journey.
      </OpenCaseModal>
    </motion.div>
  );
}

function EditBody({ children, onSave, onCancel, saving, error }) {
  return (
    <div className="space-y-4">
      {children}
      {error && <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
      <div className="flex gap-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button type="button" variant="primary" onClick={onSave} disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
      </div>
    </div>
  );
}

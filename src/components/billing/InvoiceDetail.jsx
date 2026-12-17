'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, CheckCircle2, Download, Pencil, XCircle } from 'lucide-react';
import BackLink from '@/components/ui/BackLink';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Field, { TextareaField } from '@/components/ui/Field';
import DatePickerField from '@/components/ui/DatePickerField';
import {
  issueInvoiceAction, cancelInvoiceAction, updateInvoiceAction,
  markInvoicePaidAction, waiveInvoiceAction,
} from '@/lib/actions/billingActions';
import { PATHWAY_LABELS } from '@/lib/api/enums';
import { coverageText } from '@/lib/billingConstants';
import { formatCurrency, formatDate, formatDateTime, shortId } from '@/lib/utils';

export default function InvoiceDetail({ invoice: inv, client, canSettle = false }) {
  const router = useRouter();
  const [busy, setBusy] = useState(null); // 'issue' | 'send' | 'cancel'
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [settle, setSettle] = useState(null); // 'paid' | 'waive' while its dialog is open
  const [settleError, setSettleError] = useState(null);
  const [editing, setEditing] = useState(false);

  const isDraft = inv.status === 'draft';
  const payable = inv.status === 'issued' || inv.status === 'partially_paid';
  const cancellable = (isDraft || payable) && Number(inv.amountPaid) === 0;

  async function act(kind, fn, message) {
    setBusy(kind);
    setError(null);
    setNotice(null);
    const res = await fn(inv.id);
    setBusy(null);
    if (!res.ok) {
      setError(res.error);
      if (res.status === 409) router.refresh(); // state changed elsewhere: show the current invoice
      return false;
    }
    if (message) setNotice(message);
    router.refresh();
    if (kind === 'send') setTimeout(() => router.refresh(), 4000); // the email goes out in the background: pick up its result
    return true;
  }

  // What the invoice lets the case book once paid: its lines' bookings per category.
  const coverage = {};
  for (const it of inv.items) if (it.category) coverage[it.category] = (coverage[it.category] ?? 0) + it.units;
  const coverText = coverageText(coverage);
  const clientName = client?.name ?? 'the client';
  const canWaive = payable && Number(inv.amountPaid) === 0;

  async function runSettle() {
    setBusy('settle');
    setSettleError(null);
    const fn = settle === 'paid' ? markInvoicePaidAction : waiveInvoiceAction;
    const res = await fn(inv.id);
    setBusy(null);
    if (!res.ok) {
      setSettleError(res.error);
      return;
    }
    setSettle(null);
    setNotice(settle === 'paid'
      ? `Marked as paid.${inv.caseId && coverText ? ` The case can now book ${coverText}.` : ''}`
      : `Fee waived.${inv.caseId && coverText ? ` The case can now book ${coverText}.` : ''}`);
    router.refresh();
  }

  async function cancel() {
    await act('cancel', cancelInvoiceAction);
    setConfirmCancel(false);
  }

  return (
    <div className="flex-1">
      <div className="px-4 sm:px-6 pt-4 sm:pt-6">
        <BackLink href="/invoices">Invoices</BackLink>
        <div className="flex items-start gap-3 flex-wrap mt-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="t-page-title">{inv.number}</h2>
              <Badge status={inv.displayStatus} />
            </div>
            <p className="text-sm text-plum-muted mt-1">
              {client ? <Link href={`/clients/${client.id}`} className="hover:text-plum underline-offset-2 hover:underline">{client.name}</Link> : `Client ${shortId(inv.contactId)}`}
              {' · '}Invoice date {formatDate(inv.invoiceDate)}
              {inv.dueDate && <> · Due {formatDate(inv.dueDate)}</>}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {isDraft && (
              <>
                <Button size="sm" variant="secondary" onClick={() => setEditing((v) => !v)} disabled={!!busy}>
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </Button>
                <Button size="sm" onClick={() => act('issue', issueInvoiceAction, 'Invoice issued.')} disabled={!!busy}>
                  <Check className="w-3.5 h-3.5" /> {busy === 'issue' ? 'Issuing…' : 'Issue'}
                </Button>
              </>
            )}
            {payable && canSettle && (
              <>
                <Button size="sm" onClick={() => { setSettleError(null); setSettle('paid'); }} disabled={!!busy}>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Mark paid
                </Button>
                {canWaive && (
                  <Button size="sm" variant="secondary" onClick={() => { setSettleError(null); setSettle('waive'); }} disabled={!!busy}>
                    Waive fee
                  </Button>
                )}
              </>
            )}
            {inv.status !== 'draft' && inv.status !== 'cancelled' && (
              <a href={`/invoices/${inv.id}/pdf`}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-lilac bg-lilac-soft text-ink hover:bg-lilac/50 transition-colors">
                <Download className="w-3.5 h-3.5" /> PDF
              </a>
            )}
            {cancellable && (
              <Button size="sm" variant="ghost" onClick={() => { setError(null); setConfirmCancel(true); }} disabled={!!busy}>
                <XCircle className="w-3.5 h-3.5" /> Cancel invoice
              </Button>
            )}
          </div>
        </div>
        {notice && <p role="status" className="mt-4 text-sm text-success-ink bg-success-soft border border-success/30 rounded-lg px-3 py-2">{notice}</p>}
        {error && <p role="alert" className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
      </div>

      <div className="px-4 sm:px-6 py-6 space-y-6">
        {editing && isDraft && (
          <EditDraft invoice={inv} onDone={() => { setEditing(false); router.refresh(); }} onCancel={() => setEditing(false)} />
        )}

        <Card title="Items">
          <div className="overflow-x-auto -mx-5 px-5">
            <table className="w-full text-sm min-w-[520px]">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-plum-muted border-b border-lilac/30">
                  <th className="py-2 font-semibold">Description</th>
                  <th className="py-2 font-semibold text-right">Qty</th>
                  <th className="py-2 font-semibold text-right">Unit</th>
                  <th className="py-2 font-semibold text-right">Tax</th>
                  <th className="py-2 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {inv.items.map((it) => (
                  <tr key={it.id} className="border-b border-lilac/20 last:border-0">
                    <td className="py-2.5 text-ink">{it.description}</td>
                    <td className="py-2.5 text-right text-plum-muted">{it.quantity}</td>
                    <td className="py-2.5 text-right text-plum-muted">{formatCurrency(it.unitPrice)}</td>
                    <td className="py-2.5 text-right text-plum-muted">{formatCurrency(it.taxAmount)} ({Number(it.taxRate)}%)</td>
                    <td className="py-2.5 text-right text-ink">{formatCurrency(it.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <dl className="text-sm space-y-1.5 max-w-xs ml-auto pt-2">
            <Row label="Subtotal" value={formatCurrency(inv.subtotal)} />
            <Row label="Tax" value={formatCurrency(inv.taxAmount)} />
            <Row label="Discount" value={`- ${formatCurrency(inv.discountAmount)}`} />
            <Row label="Total" value={formatCurrency(inv.total)} strong />
            <Row label="Paid" value={formatCurrency(inv.amountPaid)} />
            <Row label="Balance due" value={formatCurrency(inv.balanceDue)} strong />
          </dl>
          {inv.notes && <p className="text-sm text-plum-muted whitespace-pre-line border-t border-lilac/30 pt-3">{inv.notes}</p>}
        </Card>

        {inv.caseId && (
          <Card title="Linked case">
            <p className="text-sm text-ink">
              Pays for <span className="font-medium">{coverText || 'this case'}</span> on{' '}
              <Link href={`/cases/${inv.caseId}`} className="text-plum underline-offset-2 hover:underline">this case →</Link>
            </p>
            <p className="text-xs text-plum-muted">
              {inv.status === 'paid' || inv.status === 'waived' ? 'Paid: these bookings are available on the case.'
                : 'Once this invoice is paid or waived, the case can book exactly these. Nothing more.'}
            </p>
          </Card>
        )}

        <Card title="Payment">
          <p className="text-xs text-plum-muted">Payment is recorded by hand: use Mark paid once the money is received.</p>
        </Card>

        <Card title="Payments">
          {inv.payments.length === 0 ? (
            <p className="text-sm text-plum-muted italic">No payments received.</p>
          ) : (
            <div className="overflow-x-auto -mx-5 px-5">
              <table className="w-full text-sm min-w-[420px]">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-plum-muted border-b border-lilac/30">
                    <th className="py-2 font-semibold">Paid</th>
                    <th className="py-2 font-semibold">Reference</th>
                    <th className="py-2 font-semibold">Method</th>
                    <th className="py-2 font-semibold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {inv.payments.map((p) => (
                    <tr key={p.id} className="border-b border-lilac/20 last:border-0">
                      <td className="py-2.5 text-ink">{formatDateTime(p.paidAt)}</td>
                      <td className="py-2.5 text-plum-muted break-all">{p.reference || '—'}</td>
                      <td className="py-2.5 text-plum-muted capitalize">{p.method || '—'}</td>
                      <td className="py-2.5 text-right text-ink">{formatCurrency(p.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={!!settle}
        title={settle === 'paid' ? 'Mark this invoice as paid?' : 'Waive this invoice?'}
        confirmLabel={settle === 'paid' ? 'Mark paid' : 'Waive fee'}
        busy={busy === 'settle'}
        error={settleError}
        onConfirm={runSettle}
        onCancel={() => setSettle(null)}
      >
        {settle === 'paid'
          ? `Record the full balance of ${formatCurrency(inv.balanceDue)} as received from ${clientName}.`
          : `${clientName} will not be charged ${formatCurrency(inv.balanceDue)} for this invoice.`}
        {inv.caseId
          ? ` The linked case will be able to book ${coverText || 'what this invoice covers'}.`
          : ' This invoice is not linked to a case, so no booking is unlocked.'}
      </ConfirmDialog>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this invoice?"
        confirmLabel="Cancel invoice"
        cancelLabel="Keep"
        danger
        busy={busy === 'cancel'}
        onConfirm={cancel}
        onCancel={() => setConfirmCancel(false)}
      >
        {inv.number} will be cancelled and can no longer be paid. Invoices that already have payments can&apos;t be cancelled.
      </ConfirmDialog>
    </div>
  );
}

function EditDraft({ invoice, onDone, onCancel }) {
  const [dueDate, setDueDate] = useState(invoice.dueDate);
  const [discount, setDiscount] = useState(invoice.discountAmount);
  const [notes, setNotes] = useState(invoice.notes);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function save(ev) {
    ev.preventDefault();
    setError(null);
    if (!/^\d{1,10}(\.\d{1,2})?$/.test(discount)) return setError('Discount must be an amount with up to 2 decimals.');
    const changes = {};
    // The API can't clear a saved due date or notes, so those are only sent when non-empty and changed.
    if (dueDate && dueDate !== invoice.dueDate) changes.due_date = dueDate;
    if (Number(discount) !== Number(invoice.discountAmount)) changes.discount_amount = discount;
    if (notes.trim() && notes.trim() !== invoice.notes) changes.notes = notes.trim();
    if (!Object.keys(changes).length) return setError('Nothing has changed.');
    setSaving(true);
    const res = await updateInvoiceAction(invoice.id, changes);
    setSaving(false);
    if (res.ok) onDone();
    else setError(res.error);
  }

  return (
    <form onSubmit={save} noValidate className="bg-white rounded-xl border border-lilac/30 p-5 space-y-4">
      <h3 className="text-xs font-semibold text-plum-muted uppercase tracking-wider">Edit draft</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <DatePickerField label="Due date" id="edit-due" value={dueDate} onChange={setDueDate} />
        <Field label="Discount (INR)" id="edit-discount" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} />
      </div>
      <TextareaField label="Notes" id="edit-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      {error && <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
      <div className="flex gap-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
      </div>
    </form>
  );
}

function Row({ label, value, strong }) {
  return (
    <div className={`flex justify-between ${strong ? 'font-semibold text-ink' : 'text-plum-muted'}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Card({ title, children }) {
  return (
    <div className="bg-white rounded-xl border border-lilac/30 p-5 space-y-4">
      <h3 className="text-xs font-semibold text-plum-muted uppercase tracking-wider">{title}</h3>
      {children}
    </div>
  );
}

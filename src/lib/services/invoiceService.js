import { apiGet, apiGetAll, apiPatch, apiPost } from '@/lib/api/client';
import { isNotFound } from '@/lib/api/errors';
import { createClient } from '@/lib/supabase/server';

export const INVOICE_STATUSES = ['draft', 'issued', 'partially_paid', 'paid', 'cancelled'];

// API (InvoiceOut): ids, invoice_number, invoice_date, due_date, currency, subtotal, tax_amount,
//   discount_amount, total_amount, amount_paid, balance_due (decimal strings), status, display_status,
//   notes, issued_at, items[], payments[]. List rows have no items/payments.
function fromApi(i) {
  return {
    id: i.id,
    number: i.invoice_number,
    contactId: i.contact_id,
    therapistId: i.therapist_id,
    invoiceDate: i.invoice_date,
    dueDate: i.due_date ?? '',
    currency: i.currency,
    subtotal: String(i.subtotal),
    taxAmount: String(i.tax_amount),
    discountAmount: String(i.discount_amount),
    total: String(i.total_amount),
    amountPaid: String(i.amount_paid),
    balanceDue: String(i.balance_due),
    status: i.status,
    displayStatus: i.display_status ?? i.status,
    caseId: i.case_id ?? '',
    notes: i.notes ?? '',
    issuedAt: i.issued_at ?? null,
    createdAt: i.created_at,
    items: (i.items ?? []).map((it) => ({
      id: it.id,
      serviceId: it.service_id,
      description: it.description,
      quantity: it.quantity,
      unitPrice: String(it.unit_price),
      taxRate: String(it.tax_rate),
      lineTotal: String(it.line_total),
      taxAmount: String(it.tax_amount),
      consultationId: it.consultation_id ?? '',
      assessmentId: it.assessment_id ?? '',
      therapySessionId: it.therapy_session_id ?? '',
      category: it.category ?? '',
      units: it.units ?? it.quantity,
    })),
    payments: (i.payments ?? []).map((p) => ({
      id: p.id,
      // Payments are recorded by hand; the backend stores a placeholder id ('manual_…') that means nothing to a person.
      reference: String(p.razorpay_payment_id ?? '').startsWith('manual_') ? '' : (p.razorpay_payment_id ?? ''),
      amount: String(p.amount),
      currency: p.currency,
      method: p.method ?? '',
      status: p.status,
      paidAt: p.paid_at,
    })),
  };
}

// filters: { contactId, therapistId, status, dateFrom, dateTo }. Summaries exclude line items.
// Therapists only ever receive their own invoices.
export async function getInvoices({ contactId, therapistId, status, dateFrom, dateTo } = {}) {
  const qs = new URLSearchParams();
  if (contactId) qs.set('contact_id', contactId);
  if (therapistId) qs.set('therapist_id', therapistId);
  if (status) qs.set('status', status);
  if (dateFrom) qs.set('date_from', dateFrom);
  if (dateTo) qs.set('date_to', dateTo);
  const q = qs.toString();
  return (await apiGetAll(`/invoices${q ? `?${q}` : ''}`)).map(fromApi);
}

export async function getInvoice(id) {
  try {
    return fromApi(await apiGet(`/invoices/${encodeURIComponent(id)}`));
  } catch (err) {
    if (isNotFound(err) || err?.status === 422 /* malformed id */) return null;
    throw err;
  }
}

export async function createInvoice(data) {
  return fromApi(await apiPost('/invoices', data));
}

// Draft only (409 once issued): due_date, discount_amount, notes.
export async function updateInvoice(id, data) {
  return fromApi(await apiPatch(`/invoices/${encodeURIComponent(id)}`, data));
}

export async function issueInvoice(id) {
  return fromApi(await apiPost(`/invoices/${encodeURIComponent(id)}/issue`));
}

// The money was received by hand (cash, UPI, bank transfer). Pays the invoice in full; what it covers (its lines) becomes bookable
// on the linked case. Admin only.
export async function markInvoicePaid(id) {
  return fromApi(await apiPost(`/invoices/${encodeURIComponent(id)}/mark-paid`, {}));
}

// Waives the fee (no payment); the lines still become bookable. Only before any payment. Admin only.
export async function waiveInvoice(id) {
  return fromApi(await apiPost(`/invoices/${encodeURIComponent(id)}/waive`, {}));
}

export async function cancelInvoice(id) {
  return fromApi(await apiPost(`/invoices/${encodeURIComponent(id)}/cancel`));
}

// Server-side only: the PDF needs the bearer token. Returns { status, buffer, filename }.
export async function fetchInvoicePdf(id) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { status: 401 };
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/invoices/${encodeURIComponent(id)}/pdf`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) return { status: res.status };
  const disposition = res.headers.get('content-disposition') ?? '';
  const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? 'invoice.pdf';
  return { status: 200, buffer: await res.arrayBuffer(), filename };
}

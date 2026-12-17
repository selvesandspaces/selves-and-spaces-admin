'use server';

import { runAction } from './runAction';
import { CLINICIAN_ROLES } from '@/lib/access';
import {
  createService, updateService, deactivateService,
} from '@/lib/services/billingService';
import {
  createInvoice, updateInvoice, issueInvoice, cancelInvoice,
  markInvoicePaid, waiveInvoice,
} from '@/lib/services/invoiceService';
import { getCases } from '@/lib/services/caseService';

// 409/422 messages from the API are already readable (e.g. "Issued invoices can't be edited"), so they
// pass through. Errors are returned, not thrown.
const run = (roles, fn, paths) => runAction(roles, fn, { paths });

const ADMIN = ['admin'];
const BILLING = ['admin', 'coordinator', ...CLINICIAN_ROLES];
const SETTLERS = ['admin', 'coordinator', ...CLINICIAN_ROLES]; // a clinician can only settle an invoice issued under them (the API checks)

export async function createServiceAction(data) {
  return run(ADMIN, () => createService(data), ['/settings/services']);
}

export async function updateServiceAction(id, data) {
  return run(ADMIN, () => updateService(id, data), ['/settings/services']);
}

export async function deactivateServiceAction(id) {
  return run(ADMIN, () => deactivateService(id), ['/settings/services']);
}

export async function createInvoiceAction(data) {
  return run(BILLING, () => createInvoice(data), ['/invoices', '/clients', '/']);
}

export async function updateInvoiceAction(id, data) {
  return run(BILLING, () => updateInvoice(id, data), ['/invoices', '/clients']);
}

export async function issueInvoiceAction(id) {
  return run(BILLING, () => issueInvoice(id), ['/invoices', '/clients']);
}

export async function cancelInvoiceAction(id) {
  return run(BILLING, () => cancelInvoice(id), ['/invoices', '/clients']);
}

// Admin, coordinators and the invoice's issuer. Pays the invoice and updates the linked case step, so the case pages are refreshed too.
export async function markInvoicePaidAction(id, data) {
  return run(SETTLERS, () => markInvoicePaid(id, data), ['/invoices', '/cases', '/clients', '/']);
}

export async function waiveInvoiceAction(id, data) {
  return run(SETTLERS, () => waiveInvoice(id, data), ['/invoices', '/cases', '/clients', '/']);
}

// The client's open cases, for the invoice form's "Case" picker.
export async function getClientCasesAction(contactId) {
  return run(BILLING, async () =>
    (await getCases({ contactId })).filter((c) => c.stage !== 'closed').map((c) => ({ id: c.id, pathway: c.pathway, stage: c.stage, assessmentCoordinatorId: c.assessmentCoordinatorId, therapistId: c.therapistId })), []);
}

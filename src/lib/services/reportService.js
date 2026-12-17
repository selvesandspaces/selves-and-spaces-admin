import { apiGet } from '@/lib/api/client';

// API (TherapistReport): money fields are decimal strings and are kept as strings.
export function therapistReportFromApi(t) {
  return {
    therapistId: t.therapist_id ?? '',
    name: t.name || 'Unnamed therapist',
    clientsAssigned: t.clients_assigned ?? 0,
    clientsAttended: t.clients_attended ?? 0,
    sessionsScheduled: t.sessions_scheduled ?? 0,
    sessionsCompleted: t.sessions_completed ?? 0,
    consultationsCompleted: t.consultations_completed ?? 0,
    assessmentsCompleted: t.assessments_completed ?? 0,
    revenueGenerated: t.revenue_generated ?? '0.00',
    collectedRevenue: t.collected_revenue ?? '0.00',
    pendingInvoiceAmount: t.pending_invoice_amount ?? '0.00',
  };
}

// Admin only. Range is 1 to 366 days (the API returns 422 otherwise). E-commerce is not included.
export async function getRevenueReport({ dateFrom, dateTo, therapistId }) {
  const params = new URLSearchParams({ date_from: dateFrom, date_to: dateTo });
  if (therapistId) params.set('therapist_id', therapistId);
  const r = await apiGet(`/admin/reports/revenue?${params}`);
  return {
    dateFrom: r.date_from,
    dateTo: r.date_to,
    therapists: (r.therapists ?? []).map(therapistReportFromApi),
    totals: therapistReportFromApi(r.totals ?? {}),
  };
}

// The other admin reports. Each takes the same range and returns the API's JSON as-is (snake_case keys, money as
// decimal strings), which the views in components/reports/ read directly.
export const REPORTS = [
  { id: 'revenue', label: 'Therapist revenue', blurb: 'Service revenue and activity per therapist.' },
  { id: 'revenue-summary', label: 'Revenue summary', blurb: 'Invoiced and collected, by service type, payment method and month.' },
  { id: 'invoices', label: 'Invoices & ageing', blurb: 'Invoices by status, outstanding balance by age, and who is overdue.' },
  { id: 'leads', label: 'Leads', blurb: 'The lead funnel, sources and conversion.' },
  { id: 'clients', label: 'Clients', blurb: 'New clients, status and assignment.' },
  { id: 'appointments', label: 'Appointments', blurb: 'Status, no-show and cancellation rates per therapist.' },
  { id: 'cases', label: 'Cases', blurb: 'Where each case is in the journey, and how steps were paid.' },
  { id: 'tasks', label: 'Tasks', blurb: 'Open, done and overdue tasks per person.' },
];

export function getReport(name, { dateFrom, dateTo }) {
  const params = new URLSearchParams({ date_from: dateFrom, date_to: dateTo });
  return apiGet(`/admin/reports/${name}?${params}`);
}

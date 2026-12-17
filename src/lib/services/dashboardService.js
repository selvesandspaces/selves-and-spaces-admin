import { apiGet } from '@/lib/api/client';
import { therapistReportFromApi } from './reportService';

const counts = (c) => ({ total: c?.total ?? 0, completed: c?.completed ?? 0 });

// The API types these lists as free-form objects, so keep them as plain objects and let the UI
// pick the keys it knows (id, contact_id, contact_name, therapist_id, appointment_type, start_at, end_at, status).
const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);

export async function getAdminDashboard({ dateFrom, dateTo } = {}) {
  const params = new URLSearchParams();
  if (dateFrom) params.set('date_from', dateFrom);
  if (dateTo) params.set('date_to', dateTo);
  const qs = params.toString();
  const d = await apiGet(`/dashboard/admin${qs ? `?${qs}` : ''}`);
  return {
    dateFrom: d.date_from,
    dateTo: d.date_to,
    totalClients: d.total_clients ?? 0,
    activeClients: d.active_clients ?? 0,
    activeTherapists: d.active_therapists ?? 0,
    operationalManagers: d.operational_managers ?? 0,
    outstandingBalance: d.outstanding_invoice_balance ?? '0.00',
    consultations: counts(d.consultations),
    assessments: counts(d.assessments),
    sessions: counts(d.sessions),
    invoicesIssued: d.invoices_issued ?? 0,
    serviceRevenue: d.collected_service_revenue ?? '0.00',
    ecommerceOrders: d.ecommerce_orders ?? 0,
    ecommerceRevenue: d.ecommerce_revenue ?? '0.00',
    therapists: (d.therapists ?? []).map(therapistReportFromApi),
    // Overview KPIs
    totalLeads: d.total_leads ?? 0,
    newLeads: d.new_leads ?? 0,
    convertedLeads: d.converted_leads ?? 0,
    leadConversionRate: d.lead_conversion_rate ?? 0,
    invoicedAmount: d.invoiced_amount ?? '0.00',
    overdueInvoiceAmount: d.overdue_invoice_amount ?? '0.00',
    overdueInvoiceCount: d.overdue_invoice_count ?? 0,
    invoicesByStatus: (d.invoices_by_status ?? []).map((s) => ({ label: s.label, count: s.count })),
    openTasks: d.open_tasks ?? 0,
    overdueTasks: d.overdue_tasks ?? 0,
    currentAssessments: d.current_assessments ?? 0, // right now, clinic-wide
    currentSessions: d.current_sessions ?? 0,
    currentBookings: d.current_bookings ?? 0,
    revenueByMonth: (d.revenue_by_month ?? []).map((m) => ({ month: m.month, service: Number(m.service_collected), shop: Number(m.ecommerce) })),
  };
}

export async function getManagerDashboard() {
  const d = await apiGet('/dashboard/manager');
  return {
    newLeads: d.new_leads ?? 0,
    awaitingQualification: d.awaiting_qualification ?? 0,
    qualifiedLeads: d.qualified_leads ?? 0,
    convertedContacts: d.converted_contacts ?? 0,
    convertedLast30Days: d.converted_last_30_days ?? 0,
    unassignedClients: d.unassigned_clients ?? 0,
    upcomingConsultations: list(d.upcoming_consultations),
    openCases: d.open_cases ?? 0,
    awaitingConfirmation: d.awaiting_confirmation ?? 0,
    assessmentsAwaitingNextStep: d.assessments_awaiting_next_step ?? 0,
    currentBookings: d.current_bookings ?? 0,
    bookingsByType: d.bookings_by_type ?? {},
    unpaidInvoices: d.unpaid_invoices ?? 0,
    unpaidBalance: d.unpaid_balance ?? '0.00',
    todaysAppointments: list(d.todays_appointments),
    therapistAvailability: (d.therapist_availability ?? []).map((t) => ({
      therapistId: t.therapist_id,
      name: t.name || 'Therapist',
      hasWorkingHours: !!t.has_working_hours,
      nextFreeSlot: t.next_free_slot ?? null,
    })),
  };
}

export async function getTherapistDashboard() {
  const d = await apiGet('/dashboard/therapist');
  return {
    assignedClients: d.assigned_clients ?? 0,
    todaysAppointments: list(d.todays_appointments),
    upcomingSessions: list(d.upcoming_sessions),
    pendingSessionNotes: d.pending_session_notes ?? 0,
    completedSessions: d.completed_sessions ?? 0,
    draftInvoices: d.draft_invoices ?? 0,
    unpaidInvoices: d.unpaid_invoices ?? 0,
    unpaidBalance: d.unpaid_balance ?? '0.00',
    currentAssessments: d.current_assessments ?? 0,
    currentSessions: d.current_sessions ?? 0,
    currentBookings: d.current_bookings ?? 0,
    completedAssessments: d.completed_assessments ?? 0,
    // Consultants only: the API leaves these out for specialists and fellows.
    upcomingConsultations: d.upcoming_consultations ?? null,
    assessmentsToBill: d.assessments_to_bill ?? null,
  };
}

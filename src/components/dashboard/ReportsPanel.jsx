import Select from '@/components/ui/Select';
import Link from 'next/link';
import { getRevenueReport, getReport, REPORTS } from '@/lib/services/reportService';
import {
  RevenueSummaryReport, InvoicesReport, LeadsReport, ClientsReport, AppointmentsReport, CasesReport, TasksReport,
} from '@/components/reports/ReportViews';
import { cn } from '@/lib/utils';
import { getTherapists } from '@/lib/services/clientService';
import DateRangeForm from '@/components/dashboard/DateRangeForm';
import TherapistReportTable from '@/components/dashboard/TherapistReportTable';
import CsvButton from '@/components/reports/CsvButton';
import { isDateKey } from '@/components/calendar/calUtils';
import { todayIst, addDays, formatDate } from '@/lib/utils';

// Built here, not exported from the 'use client' module: a server component can't read properties off a client
// module's non-component exports (they are references), which is how the views silently rendered nothing.
const REPORT_VIEWS = {
  'revenue-summary': RevenueSummaryReport,
  invoices: InvoicesReport,
  leads: LeadsReport,
  clients: ClientsReport,
  appointments: AppointmentsReport,
  cases: CasesReport,
  tasks: TasksReport,
};

// The Reports tab of the dashboard. `params` are the page's search params (report, from, to, therapist).
export default async function ReportsPanel({ params }) {

  // Default: the current month so far, in IST.
  const today = todayIst();
  const from = isDateKey(params.from) ? params.from : `${today.slice(0, 8)}01`;
  const to = isDateKey(params.to) ? params.to : today;

  const current = REPORTS.find((r) => r.id === params.report) ?? REPORTS[0];
  const isTherapistReport = current.id === 'revenue';
  const therapists = isTherapistReport ? await getTherapists('therapy').catch(() => []) : [];
  const therapistId = therapists.some((t) => t.id === params.therapist) ? params.therapist : '';

  let report = null;
  let error = '';
  if (to < from) error = 'The end date must be on or after the start date.';
  else if (to > addDays(from, 366)) error = 'The range can be at most 366 days.';
  else {
    const load = isTherapistReport ? getRevenueReport({ dateFrom: from, dateTo: to, therapistId }) : getReport(current.id, { dateFrom: from, dateTo: to });
    report = await load.catch((e) => {
      error = e.message || 'Couldn’t load the report.';
      return null;
    });
  }
  const View = REPORT_VIEWS[current.id];
  const link = (id) => `/?tab=reports&report=${id}&from=${from}&to=${to}`;

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-serif font-semibold text-ink">Reports</h3>
        <p className="text-sm text-plum-muted mt-0.5">{current.blurb} {formatDate(from)} to {formatDate(to)}.</p>
      </div>

      <nav aria-label="Reports" className="flex flex-wrap gap-2">
        {REPORTS.map((r) => (
          <Link key={r.id} href={link(r.id)} aria-current={r.id === current.id ? 'page' : undefined}
            className={cn('px-3 py-1.5 text-sm rounded-lg border transition-colors',
              r.id === current.id ? 'bg-brand text-mist border-brand' : 'bg-white text-plum-muted border-plum-muted/70 hover:border-brand hover:text-plum')}>
            {r.label}
          </Link>
        ))}
      </nav>

      <DateRangeForm action="/" from={from} to={to} hidden={{ tab: 'reports', report: current.id }} resetHref={`/?tab=reports&report=${current.id}`}>
        {isTherapistReport && <div>
          <label htmlFor="therapist" className="block text-xs font-semibold text-ink/70 uppercase tracking-wider mb-1.5">Therapist</label>
          <Select id="therapist" name="therapist" defaultValue={therapistId}
            options={[{ value: '', label: 'All therapists' }, ...therapists.map((t) => ({ value: t.id, label: t.name }))]}
            className="w-56 px-3 py-2 text-sm bg-white border border-plum-muted/70 rounded-lg text-ink focus:outline-none focus:ring-2 focus:ring-brand/60" />
        </div>}
      </DateRangeForm>

      {error && <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-4 text-sm text-red-700">{error}</div>}

      {report && isTherapistReport && (
        <>
          <div className="flex justify-end">
            <CsvButton rows={report.therapists} totals={report.totals} from={report.dateFrom} to={report.dateTo} />
          </div>
          <TherapistReportTable rows={report.therapists} totals={report.totals} />
        </>
      )}
      {report && View && <View data={report} />}
      {report && !View && !isTherapistReport && <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-4 text-sm text-red-700">This report can’t be shown.</div>}
    </div>
  );
}

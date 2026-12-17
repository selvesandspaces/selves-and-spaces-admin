'use client';

import { Download } from 'lucide-react';
import { linesToCsv, downloadCsv } from '@/lib/csv';
import { REPORT_COLUMNS } from '@/components/dashboard/TherapistReportTable';

// Builds the CSV in the browser from the rows already on the page. Money stays as exact decimal strings.
export default function CsvButton({ rows, totals, from, to }) {
  function download() {
    const lines = [REPORT_COLUMNS.map((c) => c.label)];
    for (const r of rows) lines.push(REPORT_COLUMNS.map((c) => r[c.key]));
    if (totals) lines.push(REPORT_COLUMNS.map((c) => (c.key === 'name' ? 'Total' : totals[c.key])));
    downloadCsv(`revenue-report-${from}-to-${to}.csv`, linesToCsv(lines));
  }

  return (
    <button type="button" onClick={download} disabled={rows.length === 0}
      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-brand text-plum hover:bg-brand hover:text-mist transition-colors disabled:opacity-40 disabled:pointer-events-none">
      <Download className="w-4 h-4" /> Export CSV
    </button>
  );
}

// Plain CSV helpers shared by the data tables and the reports page (no React, safe anywhere).

// One CSV cell. Quotes when needed, and stops spreadsheet apps from running "=cmd()" as a formula.
export function csvEscape(v) {
  let s = String(v ?? '');
  const t = s.trimStart(); // leading spaces must not hide a formula character (' =cmd')
  if ((/^[=+\-@\t\r]/.test(s) || /^[=+\-@]/.test(t)) && Number.isNaN(Number(s))) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// Array of arrays -> CSV text (CRLF line endings).
export function linesToCsv(lines) {
  return lines.map((l) => l.map(csvEscape).join(',')).join('\r\n');
}

// columns: [{ key, label, csvValue?: (row)=>any }]; value = csvValue(row) ?? row[key].
export function toCsv(columns, rows) {
  const lines = [columns.map((c) => c.label ?? c.key)];
  for (const r of rows) {
    lines.push(columns.map((c) => (c.csvValue ? c.csvValue(r) : r[c.key])));
  }
  return linesToCsv(lines);
}

// Browser only. Adds a BOM so Excel reads UTF-8 correctly.
export function downloadCsv(filename, text) {
  const url = URL.createObjectURL(new Blob([`﻿${text}`], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

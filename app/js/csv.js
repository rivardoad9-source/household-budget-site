// CSV export of register rows (date, payee, line, amount, note), quoted for spreadsheets, saved as a download.
import { cat } from './store.js';

const cell = (v) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCsv(rows) {
  const lines = [['Date', 'Payee', 'Line', 'Amount', 'Note'].join(',')];
  for (const t of rows) lines.push([t.date, t.payee, cat(t.cat).name, (t.amount / 100).toFixed(2), t.note].map(cell).join(','));
  return lines.join('\r\n') + '\r\n';
}

export function downloadCsv(rows, name) {
  const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Reports: twelve months of income against spending, the savings rate, and where one month's money went
// by line against its limit, with each line's twelve-month average for comparison.
import { hbars, lines, pairedBars } from '../charts.js';
import { $, html } from '../dom.js';
import { addMonths, fmt, monthKey, monthName, monthTotals, spentByCategory } from '../money.js';
import { cat, state, today } from '../store.js';

let picked = null;

export function view() {
  const now = monthKey(today());
  const months = Array.from({ length: 12 }, (_, i) => addMonths(now, i - 11));
  picked ||= addMonths(now, -1);
  const totals = months.map((m) => ({ m, ...monthTotals(state.txns, m) }));
  const full = totals.slice(0, 11);
  const avgIn = Math.round(full.reduce((s, t) => s + t.income, 0) / full.length);
  const avgOut = Math.round(full.reduce((s, t) => s + t.spent, 0) / full.length);
  const best = [...full].sort((a, b) => b.net - a.net)[0];
  const worst = [...full].sort((a, b) => a.net - b.net)[0];
  const spent = spentByCategory(state.txns, picked);
  const avg = {};
  for (const m of full.map((t) => t.m)) for (const [k, v] of Object.entries(spentByCategory(state.txns, m))) avg[k] = (avg[k] || 0) + v / full.length;
  const rows = Object.entries(spent).filter(([k]) => k !== 'income').sort((a, b) => b[1] - a[1]);
  const short = (m) => monthName(m, 'short').split(' ')[0];
  const paychecks = (m) => state.txns.filter((t) => t.cat === 'income' && t.date.startsWith(m)).length;
  const biggest = (m) => {
    const t = state.txns.filter((x) => x.date.startsWith(m) && x.amount < 0 && x.cat !== 'housing').sort((a, b) => a.amount - b.amount)[0];
    return t ? `${t.payee.split(' — ')[0]} ${fmt(t.amount, { whole: true })}` : 'nothing unusual';
  };

  return html`
  <div class="head">
    <div><p class="eyebrow">Last 12 months</p><h1 tabindex="-1">Reports</h1>
    <p>${monthName(months[0])} to ${monthName(now)}. ${monthName(now, 'short')} is still running, so averages use the 11 full months.</p></div>
  </div>

  <div class="grid g4 keep2">
    <div class="card kpi"><span>Average income</span><b>${fmt(avgIn, { whole: true })}</b><span>a month</span></div>
    <div class="card kpi"><span>Average spending</span><b>${fmt(avgOut, { whole: true })}</b><span>incl. jar deposits</span></div>
    <div class="card kpi"><span>Best month</span><b>${short(best.m)} ${fmt(best.net, { whole: true, sign: true })}</b><span>${paychecks(best.m)} paychecks came in</span></div>
    <div class="card kpi"><span>Toughest month</span><b>${short(worst.m)} ${fmt(worst.net, { whole: true, sign: true })}</b><span>biggest: ${biggest(worst.m)}</span></div>
  </div>

  <div class="grid g2" style="margin-top:16px">
    <section class="card"><h2>Income vs spending</h2>${{ __raw: pairedBars(totals.map((t) => ({ label: short(t.m), a: t.income, b: t.spent })), { w: 500, h: 220 }) }}</section>
    <section class="card"><h2>Left over each month</h2>${{ __raw: lines([{ name: 'Income minus spending', color: '#2f6788', values: totals.map((t) => t.net) }], totals.map((t) => short(t.m)), { every: 1, zero: true, w: 500, h: 220 }) }}</section>
  </div>

  <section class="card" style="margin-top:16px">
    <h2>Where the money went
      <label class="small" style="display:inline-flex;gap:8px;align-items:center;font-weight:600">Month <select id="pick" style="width:auto">${months.map((m) => html`<option value="${m}" ${m === picked ? 'selected' : ''}>${monthName(m)}</option>`)}</select></label></h2>
    <div class="grid" style="grid-template-columns:minmax(0,1.3fr) minmax(0,1fr)" id="rep-grid">
      <div>${{ __raw: hbars(rows.slice(0, 12).map(([k, v]) => ({ label: cat(k).name, value: v, limit: cat(k).limit }))) }}
        <p class="small muted">Dark tick = the line's monthly limit. Red bar = over it.</p></div>
      <div class="table-wrap"><table><thead><tr><th>Line</th><th class="n">${short(picked)}</th><th class="n">12-mo avg</th></tr></thead>
      <tbody>${rows.slice(0, 12).map(([k, v]) => html`<tr><td>${cat(k).name}</td><td class="n">${fmt(v, { whole: true })}</td><td class="n muted">${fmt(Math.round(avg[k] || 0), { whole: true })}</td></tr>`)}</tbody></table></div>
    </div>
  </section>`;
}

export function wire(root) {
  if (matchMedia('(max-width: 860px)').matches) $('#rep-grid', root).style.gridTemplateColumns = 'minmax(0,1fr)';
  $('#pick', root).addEventListener('change', (e) => {
    picked = e.target.value;
    root.innerHTML = view().__raw;
    wire(root);
  });
}

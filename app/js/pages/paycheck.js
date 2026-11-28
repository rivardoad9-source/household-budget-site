// Paycheck plan: what each of the next paychecks has to cover (the bills due before the next one lands),
// what is left of it, and a 60-day forecast of the checking balance with its lowest point.
import { lines } from '../charts.js';
import { html } from '../dom.js';
import { addDays, billDate, dayLabel, fmt, forecast, isPaid, monthKey, paydays } from '../money.js';
import { state, today } from '../store.js';

export function view() {
  const t = today();
  const end = addDays(t, 75);
  // Six paychecks are shown; the seventh is kept so the sixth knows when its stretch ends.
  const all = state.incomes
    .flatMap((inc) => paydays(inc, addDays(t, 1), end).map((d) => ({ d, inc })))
    .sort((a, b) => (a.d < b.d ? -1 : 1));
  const pays = all.slice(0, 6);
  const billCats = new Set(state.bills.map((b) => b.cat));
  const flexLimit = state.categories.filter((c) => !billCats.has(c.id) && c.group !== 'Savings').reduce((s, c) => s + c.limit, 0);
  const daily = Math.round(flexLimit / 30);
  const f = forecast(state, t, 60, daily);
  const billsBetween = (from, to) => {
    const out = [];
    for (let k = monthKey(from); k <= monthKey(to); k = monthKey(addDays(`${k}-28`, 7))) {
      for (const b of state.bills) {
        const d = billDate(b, k);
        if (d >= from && d < to && !isPaid(state, b, k)) out.push({ b, d });
      }
    }
    return out.sort((a, b) => (a.d < b.d ? -1 : 1));
  };
  const labels = f.points.map((p) => dayLabel(p.date).replace(/^\w+, /, ''));

  return html`
  <div class="head">
    <div><p class="eyebrow">Paycheck plan &amp; forecast</p><h1 tabindex="-1">Give each paycheck its jobs</h1>
    <p>Each paycheck covers the bills due before the next one arrives. What is left is that stretch's everyday money.</p></div>
  </div>

  <div class="grid g3">${pays.map((p, i) => {
    const next = all[i + 1]?.d || addDays(p.d, 14);
    const due = billsBetween(p.d, next);
    const billSum = due.reduce((s, x) => s + x.b.amount, 0);
    const days = Math.round((new Date(next) - new Date(p.d)) / 86400000);
    const left = p.inc.amount - billSum;
    return html`<section class="card">
      <p class="eyebrow">${dayLabel(p.d)}</p>
      <h2>${p.inc.name.split(' — ')[0]} · ${fmt(p.inc.amount)}</h2>
      <ul class="rows small">${due.length ? due.map((x) => html`<li><span class="grow">${x.b.name} <span class="muted">${dayLabel(x.d)}</span></span><span class="amt">−${fmt(x.b.amount)}</span></li>`) : html`<li class="muted">No bills before the next payday.</li>`}</ul>
      <p style="margin:8px 0 0"><b class="${left < 0 ? 'neg' : ''}">${fmt(left)} left</b> <span class="muted small">for ${days} days, about ${fmt(Math.max(0, Math.floor(left / Math.max(1, days))), { whole: true })}/day</span></p>
    </section>`;
  })}</div>

  <section class="card" style="margin-top:16px">
    <h2>Checking balance, next 60 days <small>start ${fmt(state.checking, { whole: true })} · everyday spending ${fmt(daily, { whole: true })}/day</small></h2>
    ${{ __raw: lines([{ name: 'Forecast balance', color: '#b86a35', values: f.points.map((p) => p.bal) }], labels, { every: 10 }) }}
    <p style="margin:8px 0 0">${f.low.bal < 0
      ? html`<span class="tag bad">Heads up</span> Lowest point <b>${fmt(f.low.bal)}</b> on ${dayLabel(f.low.date)}. Move a bill's date or trim everyday spending before then.`
      : html`<span class="tag good">No overdraft</span> Lowest point <b>${fmt(f.low.bal)}</b> on ${dayLabel(f.low.date)}, just before a payday. Keep a $300 cushion above that.`}</p>
  </section>`;
}

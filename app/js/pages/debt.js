// Debt plan: the household's debts, an extra monthly payment you choose, and the two classic orders side by
// side: snowball (smallest balance first, quick wins) and avalanche (highest rate first, least interest),
// with the debt-free date, total interest and a balance chart for each. Balances can be edited.
import { lines } from '../charts.js';
import { $, $$, html, toast } from '../dom.js';
import { addMonths, fmt, monthKey, monthName, payoff, toCents } from '../money.js';
import { state, today, update } from '../store.js';

export function view() {
  const extra = state.extraDebt;
  const snow = payoff(state.debts, extra, 'snowball');
  const aval = payoff(state.debts, extra, 'avalanche');
  const base = payoff(state.debts, 0, 'avalanche');
  const key = monthKey(today());
  const free = (r) => monthName(addMonths(key, r.months), 'short');
  const total = state.debts.reduce((s, d) => s + d.balance, 0);
  const mins = state.debts.reduce((s, d) => s + d.min, 0);
  const better = aval.totalInterest <= snow.totalInterest ? 'avalanche' : 'snowball';
  // The chart runs to the slowest plan (minimums only), so all three lines reach zero.
  const len = Math.max(snow.series.length, aval.series.length, base.series.length);
  const pad = (s) => [...s, ...Array(len - s.length).fill(0)];
  const labels = Array.from({ length: len }, (_, i) => monthName(addMonths(key, i), 'short').replace(' 20', " '"));

  const plan = (name, r, blurb) => html`<section class="card">
    <h2>${name} ${better === name.toLowerCase() ? html`<span class="tag good">Less interest</span>` : html`<span class="tag copper">Fastest first win</span>`}</h2>
    <p class="small muted" style="margin:0 0 10px">${blurb}</p>
    <div class="grid g3 keep2" style="gap:10px">
      <div class="kpi"><span>Debt-free</span><b>${free(r)}</b></div>
      <div class="kpi"><span>Interest paid</span><b>${fmt(r.totalInterest, { whole: true })}</b></div>
      <div class="kpi"><span>Months</span><b>${r.months}</b></div>
    </div>
    <ol class="small" style="margin:10px 0 0;padding-left:18px">${r.order.map((d) => html`<li>${d.name}: paid off ${monthName(addMonths(key, d.doneMonth), 'short')}</li>`)}</ol>
  </section>`;

  return html`
  <div class="head">
    <div><p class="eyebrow">Debt plan</p><h1 tabindex="-1">Snowball or avalanche?</h1>
    <p>${fmt(total, { whole: true })} owed across ${state.debts.length} debts. Minimums are ${fmt(mins, { whole: true })} a month. Every extra dollar goes to one debt at a time; when it is gone, its payment rolls to the next.</p></div>
  </div>

  <section class="card">
    <form id="extra" class="actions" style="justify-content:space-between">
      <label style="flex:1;min-width:220px">Extra each month on top of minimums: <b id="extra-out">${fmt(extra, { whole: true })}</b>
        <input type="range" name="extra" min="0" max="800" step="25" value="${extra / 100}" style="padding:0"></label>
      <p class="small" style="margin:0;max-width:420px">With ${fmt(extra, { whole: true })} extra you are debt-free <b>${base.months - aval.months} months sooner</b> and pay <b>${fmt(base.totalInterest - aval.totalInterest, { whole: true })} less interest</b> than paying minimums only (${free(base)}).</p>
    </form>
  </section>

  <section class="card" style="margin-top:16px">
    <h2>Total balance, month by month</h2>
    ${{ __raw: lines([
      { name: `Avalanche · debt-free ${free(aval)}`, color: '#2f6788', values: pad(aval.series), area: true, width: 3.5, dot: true },
      { name: `Snowball · ${free(snow)}`, color: '#b86a35', values: pad(snow.series), dash: true, width: 3, dot: true },
      { name: `Minimums only · ${free(base)}`, color: '#7d8593', values: pad(base.series), width: 2.5, dot: true },
    ], labels, { every: 6, w: 960, h: 200 }) }}
  </section>

  <div class="grid g2" style="margin-top:16px">
    ${plan('Avalanche', aval, 'Highest interest rate first. Costs the least overall.')}
    ${plan('Snowball', snow, 'Smallest balance first. A debt disappears soon, which keeps people going.')}
  </div>

  <section class="card table-wrap" style="margin-top:16px">
    <h2>Your debts <small>edit a balance and press Enter</small></h2>
    <table><thead><tr><th>Debt</th><th class="n">Balance</th><th class="n">Rate</th><th class="n">Minimum</th></tr></thead>
    <tbody>${state.debts.map((d) => html`<tr><td>${d.name}</td><td class="n"><input class="money-in" inputmode="decimal" data-debt="${d.id}" aria-label="Balance of ${d.name}" value="${(d.balance / 100).toFixed(0)}"></td><td class="n">${d.apr}%</td><td class="n">${fmt(d.min)}</td></tr>`)}</tbody></table>
  </section>`;
}

export function wire(root) {
  const f = $('#extra', root);
  f.extra.addEventListener('input', () => ($('#extra-out', root).textContent = fmt(f.extra.value * 100, { whole: true })));
  f.extra.addEventListener('change', () => update((s) => (s.extraDebt = f.extra.value * 100)));
  for (const input of $$('[data-debt]', root)) {
    input.addEventListener('change', () => {
      update((s) => (s.debts.find((d) => d.id === input.dataset.debt).balance = Math.max(0, toCents(input.value))));
      toast('Balance saved. Both plans redrawn.');
    });
  }
}

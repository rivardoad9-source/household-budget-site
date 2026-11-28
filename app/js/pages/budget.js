// Budget: this month's plan line by line (limit you can edit, spent, left), grouped Needs / Wants / Savings,
// whether every dollar of income has a job, and "move money" that shifts limit from one line to another.
import { moveMoney, setLimit } from '../actions.js';
import { $, $$, bar, html, toast } from '../dom.js';
import { expectedIncome, fmt, monthKey, monthName, spentByCategory, toCents } from '../money.js';
import { cat, state, today } from '../store.js';

export function view() {
  const key = monthKey(today());
  const spent = spentByCategory(state.txns, key);
  const income = expectedIncome(state, key, today()).total;
  const planned = state.categories.reduce((s, c) => s + c.limit, 0);
  const unassigned = income - planned;
  const groups = ['Needs', 'Wants', 'Savings'];
  const sum = (list, f) => list.reduce((s, c) => s + f(c), 0);
  const options = state.categories.map((c) => html`<option value="${c.id}">${c.name}</option>`);

  return html`
  <div class="head">
    <div><p class="eyebrow">${monthName(key)}</p><h1 tabindex="-1">Budget</h1>
    <p>Give every dollar of this month's income a line. Change a limit by typing in it; it saves when you leave the box.</p></div>
  </div>

  <div class="grid g4 keep2">
    <div class="card kpi"><span>Income this month</span><b>${fmt(income, { whole: true })}</b><span>paychecks in and still to come</span></div>
    <div class="card kpi"><span>Planned</span><b>${fmt(planned, { whole: true })}</b><span>${state.categories.length} lines</span></div>
    <div class="card kpi"><span>Spent so far</span><b>${fmt(sum(state.categories, (c) => spent[c.id] || 0), { whole: true })}</b><span>bills, everyday and jars</span></div>
    <div class="card kpi"><span>${unassigned >= 0 ? 'Not yet given a job' : 'Planned past income'}</span><b class="${unassigned < 0 ? 'neg' : ''}">${fmt(unassigned, { whole: true })}</b><span>${unassigned === 0 ? 'every dollar has a job' : unassigned > 0 ? 'give it to a line or a jar' : 'trim a line below'}</span></div>
  </div>

  <div class="grid" style="grid-template-columns:minmax(0,1fr) 300px;margin-top:16px" id="budget-grid">
    <section class="card table-wrap">
      <table>
        <thead><tr><th>Line</th><th class="n">Limit</th><th class="n">Spent</th><th class="n">Left</th><th class="hide-phone" style="width:22%">Used</th></tr></thead>
        <tbody>${groups.map((g) => {
          const list = state.categories.filter((c) => c.group === g);
          return html`<tr class="group"><td>${g}</td><td class="n">${fmt(sum(list, (c) => c.limit), { whole: true })}</td><td class="n">${fmt(sum(list, (c) => spent[c.id] || 0), { whole: true })}</td><td class="n">${fmt(sum(list, (c) => c.limit - (spent[c.id] || 0)), { whole: true })}</td><td class="hide-phone"></td></tr>
          ${list.map((c) => {
            const used = spent[c.id] || 0;
            const left = c.limit - used;
            return html`<tr><td>${c.name}</td>
              <td class="n"><input class="money-in" inputmode="decimal" aria-label="Limit for ${c.name}" data-limit="${c.id}" value="${(c.limit / 100).toFixed(0)}"></td>
              <td class="n">${fmt(used)}</td><td class="n ${left < 0 ? 'neg' : ''}"><b>${fmt(left)}</b></td><td class="hide-phone">${bar(used, c.limit)}</td></tr>`;
          })}`;
        })}</tbody>
      </table>
    </section>

    <aside class="stack">
      <section class="card">
        <h2>Move money</h2>
        <p class="small muted" style="margin:0 0 10px">Overspent a line? Cover it from one with room. The total plan stays the same.</p>
        <form id="move" class="stack">
          <label>From<select name="from">${options}</select></label>
          <label>To<select name="to">${options}</select></label>
          <label>Amount ($)<input name="amount" inputmode="decimal" value="40" required></label>
          <button class="primary" type="submit">Move it</button>
        </form>
      </section>
      <section class="card">
        <h2>Recent moves</h2>
        ${state.moves.length
          ? html`<ul class="rows">${state.moves.slice(0, 6).map((m) => html`<li class="small"><span class="grow">${cat(m.from).name} → ${cat(m.to).name}</span><span class="amt">${fmt(m.amount, { whole: true })}</span></li>`)}</ul>`
          : html`<p class="small muted">No moves yet this month. Each one shows here with its amount.</p>`}
      </section>
    </aside>
  </div>`;
}

export function wire(root) {
  const form = $('#move', root);
  form.from.value = 'fun';
  form.to.value = 'dining';
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    toast(moveMoney(form.from.value, form.to.value, toCents(form.amount.value)));
  });
  for (const input of $$('[data-limit]', root)) {
    input.addEventListener('change', () => {
      setLimit(input.dataset.limit, toCents(input.value));
      toast(`Limit saved: ${fmt(toCents(input.value), { whole: true })}.`);
    });
  }
  if (matchMedia('(max-width: 860px)').matches) $('#budget-grid', root).style.gridTemplateColumns = 'minmax(0,1fr)';
}

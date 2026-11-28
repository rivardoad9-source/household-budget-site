// Spending: the register. Add a purchase or income, search by payee or note, filter by month and line,
// delete a mistake (with undo), and export what is shown as a CSV file for a spreadsheet.
import { addTxn, deleteTxn } from '../actions.js';
import { $, html, toast } from '../dom.js';
import { addMonths, dayLabel, fmt, monthKey, monthName, toCents } from '../money.js';
import { cat, state, today } from '../store.js';

let filter = { q: '', month: '', cat: '' };

function filtered() {
  const q = filter.q.trim().toLowerCase();
  return state.txns.filter(
    (t) =>
      (!filter.month || t.date.startsWith(filter.month)) &&
      (!filter.cat || t.cat === filter.cat) &&
      (!q || t.payee.toLowerCase().includes(q) || (t.note || '').toLowerCase().includes(q)),
  );
}

function list() {
  const rows = filtered();
  const inSum = rows.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const outSum = rows.filter((t) => t.amount < 0).reduce((s, t) => s - t.amount, 0);
  return html`
    <p class="small muted" style="margin:0 0 8px" id="count">${rows.length} entries · in ${fmt(inSum)} · out ${fmt(outSum)}</p>
    <ul class="rows">${rows.slice(0, 80).map((t) => html`
      <li><div class="grow"><b>${t.payee}</b><div class="small muted">${dayLabel(t.date)} · ${cat(t.cat).name}${t.note ? ' · ' + t.note : ''}</div></div>
      <span class="amt ${t.amount > 0 ? 'pos' : ''}">${fmt(t.amount, { sign: t.amount > 0 })}</span>
      <button class="mini ghost danger" data-del="${t.id}" aria-label="Delete ${t.payee} on ${t.date}">Delete</button></li>`)}</ul>
    ${rows.length > 80 ? html`<p class="small muted">Showing the newest 80. Narrow the month or line to see the rest.</p>` : ''}
    ${rows.length === 0 ? html`<p class="muted">Nothing matches. Clear the search or pick another month.</p>` : ''}`;
}

export function view(params) {
  const key = monthKey(today());
  if (params.cat !== undefined) filter.cat = params.cat;
  if (!filter.month && params.month !== undefined) filter.month = params.month;
  const months = Array.from({ length: 12 }, (_, i) => addMonths(key, -i));
  return html`
  <div class="head">
    <div><p class="eyebrow">Register</p><h1 tabindex="-1">Spending &amp; income</h1>
    <p>Every purchase, bill and paycheck. Add what you spend the day you spend it; it takes ten seconds.</p></div>
    <div class="actions"><button id="csv">Export CSV</button></div>
  </div>

  <section class="card" id="add-card">
    <h2>Add an entry</h2>
    <form id="add" class="form">
      <label>Date<input type="date" name="date" value="${today()}" required></label>
      <label>Payee<input name="payee" placeholder="e.g. Fernhill Market" required></label>
      <label>Line<select name="cat">${state.categories.map((c) => html`<option value="${c.id}">${c.name}</option>`)}<option value="income">Income</option></select></label>
      <label>Amount ($)<input name="amount" inputmode="decimal" placeholder="42.50" required></label>
      <label>Note<input name="note" placeholder="optional"></label>
      <button class="primary" type="submit">Add</button>
    </form>
  </section>

  <section class="card" style="margin-top:16px">
    <div class="form" style="margin-bottom:12px">
      <label>Search<input type="search" id="q" placeholder="Payee or note" value="${filter.q}"></label>
      <label>Month<select id="month"><option value="">All 12 months</option>${months.map((m) => html`<option value="${m}" ${m === filter.month ? 'selected' : ''}>${monthName(m)}</option>`)}</select></label>
      <label>Line<select id="cat"><option value="">All lines</option>${state.categories.map((c) => html`<option value="${c.id}" ${c.id === filter.cat ? 'selected' : ''}>${c.name}</option>`)}<option value="income" ${filter.cat === 'income' ? 'selected' : ''}>Income</option></select></label>
      <button type="button" id="clear" class="ghost">Clear filters</button>
    </div>
    <div id="list">${list()}</div>
  </section>`;
}

export function wire(root, params) {
  const form = $('#add', root);
  if (params.add) form.payee.focus();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const isIncome = form.cat.value === 'income';
    const cents = Math.abs(toCents(form.amount.value));
    if (!cents) return toast('Type an amount above $0.');
    addTxn({ date: form.date.value, payee: form.payee.value.trim(), cat: form.cat.value, amount: isIncome ? cents : -cents, note: form.note.value.trim() });
    toast(`Added ${form.payee.value.trim()}: ${fmt(isIncome ? cents : -cents, { sign: isIncome })}.`);
  });

  const redraw = () => ($('#list', root).innerHTML = list().__raw);
  $('#q', root).addEventListener('input', (e) => ((filter.q = e.target.value), redraw()));
  $('#month', root).addEventListener('change', (e) => ((filter.month = e.target.value), redraw()));
  $('#cat', root).addEventListener('change', (e) => ((filter.cat = e.target.value), redraw()));
  $('#clear', root).addEventListener('click', () => {
    filter = { q: '', month: '', cat: '' };
    location.hash = '#/transactions';
    $('#q', root).value = '';
    $('#month', root).value = '';
    $('#cat', root).value = '';
    redraw();
  });
  $('#list', root).addEventListener('click', (e) => {
    const id = e.target.closest('[data-del]')?.dataset.del;
    if (!id) return;
    const t = deleteTxn(id);
    toast(`Deleted ${t.payee}. Add it again from the form if that was a mistake.`);
  });
  $('#csv', root).addEventListener('click', async () => {
    const { downloadCsv } = await import('../csv.js');
    const rows = filtered();
    downloadCsv(rows, `copper-jar-${filter.month || 'all'}.csv`);
    toast(`Saved ${rows.length} rows as CSV.`);
  });
}

// Bills: a month calendar of every bill and payday, a checklist to mark each bill paid (or undo it),
// the month's paid / still-to-pay totals, and a form to add a new bill.
import { markPaid, unmarkPaid } from '../actions.js';
import { $, html, toast } from '../dom.js';
import { addMonths, billDate, daysInMonth, fmt, isPaid, monthKey, monthName, parse, paydays, toCents } from '../money.js';
import { state, today, uid, update } from '../store.js';

let shown = null;

export function view(params) {
  const now = monthKey(today());
  shown = params.m || shown || now;
  const key = shown;
  const first = parse(`${key}-01`).getDay();
  const lead = (first + 6) % 7; // weeks start on Monday
  const n = daysInMonth(key);
  const bills = state.bills.map((b) => ({ b, date: billDate(b, key), paid: isPaid(state, b, key) })).sort((a, b) => (a.date < b.date ? -1 : 1));
  const pays = state.incomes.flatMap((i) => paydays(i, `${key}-01`, `${key}-${n}`).map((d) => ({ d, i })));
  const paidSum = bills.filter((x) => x.paid).reduce((s, x) => s + x.b.amount, 0);
  const dueSum = bills.filter((x) => !x.paid).reduce((s, x) => s + x.b.amount, 0);
  const payIn = pays.reduce((s, p) => s + p.i.amount, 0);
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(html`<div class="day blank" aria-hidden="true"></div>`);
  for (let d = 1; d <= n; d++) {
    const date = `${key}-${String(d).padStart(2, '0')}`;
    cells.push(html`<div class="day ${date === today() ? 'today' : ''}"><span class="d">${d}</span>
      ${pays.filter((p) => p.d === date).map((p) => html`<span class="chip pay" title="${p.i.name}">+${p.i.name.split(' — ')[0]} ${fmt(p.i.amount, { whole: true })}</span>`)}
      ${bills.filter((x) => x.date === date).map((x) => html`<span class="chip ${x.paid ? 'paid' : ''}" title="${x.b.name} ${fmt(x.b.amount)}">${x.b.short || x.b.name.slice(0, 9)} ${fmt(x.b.amount, { whole: true })}</span>`)}</div>`);
  }

  return html`
  <div class="head">
    <div><p class="eyebrow">Bills &amp; paydays</p><h1 tabindex="-1">${monthName(key)}</h1>
    <p>${bills.length} bills, ${fmt(paidSum + dueSum)} in all: <b>${fmt(paidSum)} paid</b>, <b>${fmt(dueSum)} still to pay</b>.</p></div>
    <div class="actions"><a class="btn" href="#/bills?m=${addMonths(key, -1)}">← ${monthName(addMonths(key, -1), 'short')}</a>
    ${key !== now ? html`<a class="btn" href="#/bills?m=${now}">This month</a>` : ''}
    <a class="btn" href="#/bills?m=${addMonths(key, 1)}">${monthName(addMonths(key, 1), 'short')} →</a></div>
  </div>

  <div class="grid" style="grid-template-columns:minmax(0,1.75fr) minmax(0,1fr)" id="bills-grid">
    <section class="card">
      <div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => html`<div class="dow">${d}</div>`)}${cells}</div>
      <p class="small muted" style="margin:10px 0 0"><span class="chip pay" style="display:inline">+ payday</span> <span class="chip" style="display:inline">bill due</span> <span class="chip paid" style="display:inline">paid</span></p>
      <div class="grid g3" style="margin-top:12px;gap:10px">
        <div class="kpi"><span>Paydays in</span><b class="pos">${fmt(payIn, { whole: true })}</b><span>${pays.length} paychecks</span></div>
        <div class="kpi"><span>Bills out</span><b>${fmt(paidSum + dueSum, { whole: true })}</b><span>${bills.filter((x) => !x.b.autopay).length} paid by hand</span></div>
        <div class="kpi"><span>Left after bills</span><b>${fmt(payIn - paidSum - dueSum, { whole: true })}</b><span>for jars and everyday</span></div>
      </div>
    </section>

    <section class="card">
      <h2>Checklist <small>${bills.filter((x) => x.paid).length} of ${bills.length} paid · tap to mark</small></h2>
      <ul class="rows tight">${bills.map((x) => html`
        <li><span class="day-n" title="Due day ${x.b.day}">${x.b.day}</span><div class="grow"><b class="one">${x.b.name.split(' — ')[0].replace(/ \(.*\)$/, '')}</b></div>
        <span class="amt">${fmt(x.b.amount, { whole: true })}</span>
        <button class="mini ${x.paid || x.b.autopay ? '' : 'primary'}" data-bill="${x.b.id}" data-paid="${x.paid ? 1 : 0}">${x.paid ? 'Paid ✓' : x.b.autopay ? 'Autopay ✓' : 'Pay'}</button></li>`)}</ul>
    </section>
  </div>

  <section class="card" style="margin-top:16px">
    <h2>Add a bill</h2>
    <form id="add-bill" class="form">
      <label>Name<input name="name" placeholder="e.g. Gym membership" required></label>
      <label>Amount ($)<input name="amount" inputmode="decimal" placeholder="35" required></label>
      <label>Day of month<input name="day" type="number" min="1" max="31" value="15" required></label>
      <label>Line<select name="cat">${state.categories.map((c) => html`<option value="${c.id}">${c.name}</option>`)}</select></label>
      <label>Autopay<select name="autopay"><option value="1">Yes</option><option value="0">No, I pay it</option></select></label>
      <button class="primary" type="submit">Add bill</button>
    </form>
  </section>`;
}

export function wire(root) {
  if (matchMedia('(max-width: 860px)').matches) $('#bills-grid', root).style.gridTemplateColumns = 'minmax(0,1fr)';
  // Listen on the grid (redrawn with the page), never on root, which outlives every render.
  $('#bills-grid', root).addEventListener('click', (e) => {
    const b = e.target.closest('[data-bill]');
    if (!b) return;
    toast(b.dataset.paid === '1' ? unmarkPaid(b.dataset.bill, shown) : markPaid(b.dataset.bill, shown));
  });
  const f = $('#add-bill', root);
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const bill = { id: uid('b'), name: f.name.value.trim(), short: f.name.value.trim().split(' ')[0].slice(0, 9), amount: Math.abs(toCents(f.amount.value)), day: Math.min(31, Math.max(1, Number(f.day.value))), cat: f.cat.value, autopay: f.autopay.value === '1' };
    if (!bill.amount) return toast('Type an amount above $0.');
    update((s) => {
      s.bills.push(bill);
      s.categories.find((c) => c.id === bill.cat).limit += bill.amount;
    });
    toast(`${bill.name} added on day ${bill.day}; its line's limit went up by ${fmt(bill.amount)}.`);
  });
}

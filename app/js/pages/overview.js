// Overview: the one number to live by this week (safe to spend after bills and jars), where the month's money
// went, what needs doing this week (each with the button that does it), the bills coming up, and the lines
// closest to their limit.
import { addToJar, markPaid, moveMoney } from '../actions.js';
import { donut } from '../charts.js';
import { $$, bar, html, raw, toast } from '../dom.js';
import { dayLabel, fmt, monthKey, monthName, parse, spendingPlan, spentByCategory, upcomingBills } from '../money.js';
import { state, today } from '../store.js';
import { thisWeek } from '../this-week.js';

const SLICES = [
  ['Bills', '#8f4c20'],
  ['Jars', '#e0a273'],
  ['Groceries', '#2f6788'],
  ['Fuel', '#7fa3c0'],
  ['Dining & fun', '#6b4d8a'],
  ['Other', '#b9b0a3'],
];

// This month's spending in six slices for the donut.
function slices(spent) {
  const billCats = new Set(state.bills.map((b) => b.cat));
  const sum = { Bills: 0, Jars: 0, Groceries: 0, Fuel: 0, 'Dining & fun': 0, Other: 0 };
  for (const [id, v] of Object.entries(spent)) {
    if (billCats.has(id)) sum.Bills += v;
    else if (id === 'savings') sum.Jars += v;
    else if (id === 'groceries') sum.Groceries += v;
    else if (id === 'transport') sum.Fuel += v;
    else if (id === 'dining' || id === 'fun') sum['Dining & fun'] += v;
    else sum.Other += v;
  }
  return SLICES.map(([label, color]) => ({ label, color, value: sum[label] }));
}

export function view() {
  const t = today();
  const key = monthKey(t);
  const plan = spendingPlan(state, t);
  const todo = thisWeek(state, t, plan, 4);
  const upcoming = upcomingBills(state, t, 14);
  const spent = spentByCategory(state.txns, key);
  const billCats = new Set(state.bills.map((b) => b.cat));
  const watch = state.categories
    .filter((c) => !billCats.has(c.id) && c.group !== 'Savings' && c.limit > 0)
    .map((c) => ({ c, used: spent[c.id] || 0 }))
    .sort((a, b) => b.used / b.c.limit - a.used / a.c.limit)
    .slice(0, 3);
  const month = monthName(key, 'long').split(' ')[0];
  const flowTotal = Math.max(plan.income, plan.bills + plan.jars + plan.flexSpent);
  const w = (v) => ((Math.max(0, v) / flowTotal) * 100).toFixed(1) + '%';
  const date = parse(t).toLocaleString('en-US', { weekday: 'long', day: 'numeric', month: 'long' });
  const pie = slices(spent);
  const savedRate = plan.income ? Math.round((plan.jars / plan.income) * 100) : 0;
  const needs = state.categories.filter((c) => c.group === 'Needs').reduce((s, c) => s + c.limit, 0);
  const emergency = state.jars.find((j) => j.id === 'emergency');
  const runway = emergency && needs ? (emergency.saved / needs).toFixed(1) : '0';

  return html`
  <div class="head">
    <div><p class="eyebrow">${date} · ${state.household.name}</p><h1 tabindex="-1">After bills, here is your week</h1></div>
    <div class="actions"><a class="btn primary" href="#/transactions?add=1">+ Add spending</a><a class="btn" href="#/budget">Move money</a><a class="btn" href="#/guides">Guides</a></div>
  </div>

  <section class="hero" aria-label="Safe to spend">
    <div>
      <div class="label">Safe to spend this week</div>
      <div class="big">${fmt(plan.safeThisWeek, { whole: true })}</div>
      <p class="lead">${fmt(plan.perDay, { whole: true })} a day to ${dayLabel(plan.weekEnd)}${plan.weekDays < 7 ? raw(`, ${fmt(plan.nextPerDay, { whole: true })}/day from the 1st`) : ''}. Bills and jars already set aside.</p>
      <div class="flow" aria-hidden="true">
        <i style="width:${w(plan.bills)};background:#f0c7a4"></i><i style="width:${w(plan.jars)};background:#e0a273"></i><i style="width:${w(plan.flexSpent)};background:#9cc0db"></i><i style="width:${w(plan.left)};background:#fff"></i>
      </div>
      <div class="legend"><span style="--c:#f0c7a4">Bills ${fmt(plan.bills, { whole: true })}</span><span style="--c:#e0a273">Jars ${fmt(plan.jars, { whole: true })}</span><span style="--c:#9cc0db">Spent ${fmt(plan.flexSpent, { whole: true })}</span><span style="--c:#fff">Left ${fmt(plan.left, { whole: true })}</span></div>
    </div>
    <div class="split">
      <div><span>${month} income</span><b>${fmt(plan.income, { whole: true })}</b></div>
      <div><span>After bills &amp; jars</span><b>${fmt(plan.afterBills, { whole: true })}</b></div>
      <div><span>Left for everyday</span><b>${fmt(plan.left, { whole: true })}</b></div>
      <div><span>In checking</span><b>${fmt(state.checking, { whole: true })}</b></div>
      <div><span>Saved this month</span><b>${savedRate}%</b></div>
      <div><span>Emergency runway</span><b>${runway} mo</b></div>
    </div>
  </section>

  <div class="grid cover3" style="margin-top:16px">
    <section class="card">
      <h2>Do this week <small>${todo.length} to do</small></h2>
      ${todo.length ? html`<ul class="rows todo">${todo.map((it, i) => html`
        <li><span class="dot ${it.kind}" aria-hidden="true">${it.mark}</span>
          <div class="grow"><b>${it.title}</b><span>${it.detail}</span>
          ${it.act ? (it.act.act === 'link' ? html`<a class="small" href="${it.act.href}">${it.act.label} →</a>` : html`<button class="mini" data-todo="${i}">${it.act.label}</button>`) : ''}</div></li>`)}</ul>`
        : html`<p class="muted">Nothing needs you this week. Bills are paid or on autopay, and every line is under its limit.</p>`}
    </section>

    <section class="card">
      <h2>Bills, next 14 days <a href="#/bills">Calendar</a></h2>
      <ul class="rows tight">${upcoming.slice(0, 7).map((u) => html`
        <li><span class="date-chip"><b>${parse(u.date).getDate()}</b>${parse(u.date).toLocaleString('en-US', { month: 'short' })}</span>
        <div class="grow"><b class="one">${u.bill.short || u.bill.name}</b><div class="small muted">${u.paid ? html`<span class="st good">paid</span>` : u.bill.autopay ? 'autopay' : html`<span class="st warn">by hand</span>`}</div></div>
        <span class="amt">${fmt(u.bill.amount, { whole: true })}</span>
        ${u.paid || u.bill.autopay ? '' : html`<button class="mini" data-pay="${u.bill.id}" data-key="${u.key}">Mark paid</button>`}</li>`)}</ul>
    </section>

    <section class="card">
      <h2>Where ${month} went <a href="#/reports">Reports</a></h2>
      <div class="pie">${raw(donut(pie, { title: `Spending in ${month}` }))}
        <ul class="key">${pie.map((p) => html`<li><i style="background:${p.color}"></i>${p.label}<b>${fmt(p.value, { whole: true })}</b></li>`)}</ul></div>
      <h3 style="margin:12px 0 4px">Closest to the limit</h3>
      <ul class="rows tight">${watch.map(({ c, used }) => html`
        <li><div class="grow"><div style="display:flex;justify-content:space-between;gap:8px"><b class="small">${c.name}</b><span class="small num">${fmt(used, { whole: true })} / ${fmt(c.limit, { whole: true })}</span></div>${bar(used, c.limit)}</div></li>`)}</ul>
    </section>
  </div>`;
}

export function wire(root) {
  const todo = thisWeek(state, today(), spendingPlan(state, today()), 4);
  for (const b of $$('[data-todo]', root)) {
    b.addEventListener('click', () => {
      const a = todo[Number(b.dataset.todo)].act;
      if (a.act === 'pay') toast(markPaid(a.bill, a.key));
      if (a.act === 'move') toast(moveMoney(a.from, a.to, a.amount));
      if (a.act === 'jar') toast(addToJar(a.jar, a.amount));
    });
  }
  for (const b of $$('[data-pay]', root)) b.addEventListener('click', () => toast(markPaid(b.dataset.pay, b.dataset.key)));
}

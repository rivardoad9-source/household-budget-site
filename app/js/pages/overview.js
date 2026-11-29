// Overview: the one number to live by this week (safe to spend after bills and jars), six months of income
// against spending, what needs doing this week (each with the button that does it), money in and out over the
// next 14 days, and every everyday line against its limit.
import { addToJar, markPaid, moveMoney } from '../actions.js';
import { miniBars } from '../charts.js';
import { $$, bar, html, raw, toast } from '../dom.js';
import {
  addDays, addMonths, dayLabel, daysBetween, fmt, monthKey, monthName, monthTotals, parse, paydays, spendingPlan, spentByCategory, upcomingBills,
} from '../money.js';
import { state, today } from '../store.js';
import { thisWeek } from '../this-week.js';

// Money in and out over the next 14 days: bills and paydays in one dated list.
function inAndOut(t) {
  const end = addDays(t, 14);
  const rows = upcomingBills(state, t, 14).map((u) => ({ ...u, kind: 'bill' }));
  for (const inc of state.incomes) for (const d of paydays(inc, addDays(t, 1), end)) rows.push({ kind: 'pay', date: d, inc });
  return rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.kind === 'pay' ? -1 : 1));
}

export function view() {
  const t = today();
  const key = monthKey(t);
  const plan = spendingPlan(state, t);
  const todo = thisWeek(state, t, plan, 3);
  const flow = inAndOut(t);
  const nextPay = flow.find((r) => r.kind === 'pay');
  const spent = spentByCategory(state.txns, key);
  const billCats = new Set(state.bills.map((b) => b.cat));
  const lines = state.categories
    .filter((c) => !billCats.has(c.id) && c.group !== 'Savings' && c.limit > 0)
    .map((c) => ({ c, used: spent[c.id] || 0 }))
    .sort((a, b) => b.used / b.c.limit - a.used / a.c.limit);
  const over = lines.filter((l) => l.used > l.c.limit).length;
  const month = monthName(key, 'long').split(' ')[0];
  const nextMonth = monthName(addMonths(key, 1), 'long').split(' ')[0];
  const flowTotal = Math.max(plan.income, plan.bills + plan.jars + plan.flexSpent);
  const w = (v) => ((Math.max(0, v) / flowTotal) * 100).toFixed(1) + '%';
  const date = parse(t).toLocaleString('en-US', { weekday: 'long', day: 'numeric', month: 'long' });
  const months = Array.from({ length: 6 }, (_, i) => addMonths(key, i - 6));
  const trend = months.map((m) => ({ m, ...monthTotals(state.txns, m) }));
  const kept = Math.round(trend.reduce((s, r) => s + r.net, 0) / trend.length);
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
      <div class="label">Safe to spend this week · to ${dayLabel(plan.weekEnd)}</div>
      <div class="big">${fmt(plan.safeThisWeek, { whole: true })}</div>
      <div class="parts">${plan.nextPart
        ? html`<span><b>${fmt(plan.thisPart, { whole: true })}</b> left in ${month}</span><i>+</i><span><b>${fmt(plan.nextPart, { whole: true })}</b> for ${7 - plan.weekDays} days of ${nextMonth.slice(0, 3)} (${fmt(plan.nextPerDay, { whole: true })}/day)</span>`
        : html`<span><b>7 days × ${fmt(plan.perDay, { whole: true })}</b>, an even share of the ${fmt(plan.left, { whole: true })} left for ${month}</span>`}</div>
      <p class="lead">About ${fmt(plan.weekAvg, { whole: true })} a day. Bills and jar deposits are already set aside.</p>
      <div class="flow-label">${month} so far</div>
      <div class="flow" aria-hidden="true">
        <i style="width:${w(plan.bills)};background:#f0c7a4"></i><i style="width:${w(plan.jars)};background:#e0a273"></i><i style="width:${w(plan.flexSpent)};background:#9cc0db"></i><i style="width:${w(plan.left)};background:#fff"></i>
      </div>
      <div class="legend"><span style="--c:#f0c7a4">Bills ${fmt(plan.bills, { whole: true })}</span><span style="--c:#e0a273">Jars ${fmt(plan.jars, { whole: true })}</span><span style="--c:#9cc0db">Spent ${fmt(plan.flexSpent, { whole: true })}</span><span style="--c:#fff">Left ${fmt(plan.left, { whole: true })}</span></div>
    </div>
    <div class="side">
      <div class="split">
        <div><span>${month} income</span><b>${fmt(plan.income, { whole: true })}</b></div>
        <div><span>After bills &amp; jars</span><b>${fmt(plan.afterBills, { whole: true })}</b></div>
        <div><span>In checking</span><b>${fmt(state.checking, { whole: true })}</b></div>
      </div>
      <div class="trend">
        <div class="trend-head"><span>Last 6 months · <i class="k in"></i>in <i class="k out"></i>out</span><span>kept ${fmt(kept, { whole: true, sign: true })}/mo</span></div>
        ${raw(miniBars(trend.map((r) => ({ label: monthName(r.m, 'short').slice(0, 3), a: r.income, b: r.spent }))))}
        <div class="trend-foot"><span>Saved <b>${savedRate}%</b> of pay</span><span>Emergency fund <b>${runway} months</b></span></div>
      </div>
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
      <h2>Next 14 days <small>${nextPay ? `payday in ${daysBetween(t, nextPay.date)} days` : ''}</small></h2>
      <ul class="rows tight">${flow.slice(0, 4).map((r) => r.kind === 'pay'
        ? html`<li class="payrow"><span class="date-chip pay"><b>${parse(r.date).getDate()}</b>${parse(r.date).toLocaleString('en-US', { month: 'short' })}</span>
          <div class="grow"><b class="one">${r.inc.name.split(' — ')[0]}'s pay</b><div class="small muted">${r.inc.name.split(' — ')[1] || 'paycheck'}</div></div>
          <span class="amt pos">+${fmt(r.inc.amount, { whole: true })}</span></li>`
        : html`<li><span class="date-chip"><b>${parse(r.date).getDate()}</b>${parse(r.date).toLocaleString('en-US', { month: 'short' })}</span>
          <div class="grow"><b class="one">${r.bill.name.split(' — ')[0]}</b><div class="small muted">${r.paid ? html`<span class="st good">paid</span>` : r.bill.autopay ? 'autopay' : html`<span class="st warn">by hand</span>`}</div></div>
          <span class="amt">−${fmt(r.bill.amount, { whole: true })}</span>
          ${r.paid || r.bill.autopay ? '' : html`<button class="mini" data-pay="${r.bill.id}" data-key="${r.key}">Mark paid</button>`}</li>`)}</ul>
      <a class="small" href="#/bills">${flow.length - 4} more · bills calendar →</a>
    </section>

    <section class="card">
      <h2>Budget vs actual <small>${over ? `${over} over` : 'all within'} · ${month}</small></h2>
      <ul class="bva">${lines.slice(0, 6).map(({ c, used }) => html`
        <li><span class="nm">${c.name}</span>${bar(used, c.limit)}<span class="num ${used > c.limit ? 'neg-red' : ''}">${fmt(used, { whole: true })}<small>/${fmt(c.limit, { whole: true })}</small></span></li>`)}</ul>
      <a class="small" href="#/budget">All ${lines.length} lines · edit limits →</a>
    </section>
  </div>`;
}

export function wire(root) {
  const todo = thisWeek(state, today(), spendingPlan(state, today()), 3);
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

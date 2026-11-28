// Overview: the one number to live by this week (safe to spend), where the month's money went after bills,
// what needs doing this week, the bills coming up and the budget lines to watch.
import { addToJar, markPaid, moveMoney } from '../actions.js';
import { $$, bar, html, raw, toast } from '../dom.js';
import { dayLabel, fmt, monthKey, monthName, parse, spendingPlan, spentByCategory, upcomingBills } from '../money.js';
import { state, today } from '../store.js';
import { thisWeek } from '../this-week.js';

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
    .slice(0, 6);
  const month = monthName(key, 'long').split(' ')[0];
  const flowTotal = Math.max(plan.income, plan.bills + plan.jars + plan.flexSpent);
  const w = (v) => ((Math.max(0, v) / flowTotal) * 100).toFixed(1) + '%';
  const date = parse(t).toLocaleString('en-US', { weekday: 'long', day: 'numeric', month: 'long' });

  return html`
  <div class="head">
    <div><p class="eyebrow">${date}</p><h1 tabindex="-1">This week at a glance</h1>
    <p>${state.household.people}. Week check-in day: ${state.household.checkin}.</p></div>
    <div class="actions"><a class="btn primary" href="#/transactions?add=1">+ Add spending</a><a class="btn" href="#/budget">Move money</a></div>
  </div>

  <section class="hero" aria-label="Safe to spend">
    <div>
      <div class="label">Safe to spend this week</div>
      <div class="big">${fmt(plan.safeThisWeek, { whole: true })}</div>
      <p>Through ${dayLabel(plan.weekEnd)}: ${fmt(plan.perDay, { whole: true })} a day for the ${plan.weekDays} days left in ${month}${plan.weekDays < 7 ? raw(`, then ${fmt(plan.nextPerDay, { whole: true })} a day`) : ''}. Bills and jar deposits are already set aside.</p>
      <div class="flow" aria-hidden="true">
        <i style="width:${w(plan.bills)};background:#b86a35"></i><i style="width:${w(plan.jars)};background:#e0a273"></i><i style="width:${w(plan.flexSpent)};background:#6f8fb0"></i><i style="width:${w(plan.left)};background:#f1ede6"></i>
      </div>
      <div class="legend"><span style="--c:#b86a35">Bills ${fmt(plan.bills, { whole: true })}</span><span style="--c:#e0a273">Jars ${fmt(plan.jars, { whole: true })}</span><span style="--c:#6f8fb0">Everyday spent ${fmt(plan.flexSpent, { whole: true })}</span><span style="--c:#f1ede6">Left ${fmt(plan.left, { whole: true })}</span></div>
    </div>
    <div class="split">
      <div><span>${month} income</span><b>${fmt(plan.income, { whole: true })}</b></div>
      <div><span>After bills &amp; jars</span><b>${fmt(plan.afterBills, { whole: true })}</b></div>
      <div><span>Left for everyday</span><b>${fmt(plan.left, { whole: true })}</b></div>
      <div><span>In checking now</span><b>${fmt(state.checking, { whole: true })}</b></div>
    </div>
  </section>

  <div class="grid g3" style="margin-top:16px">
    <section class="card">
      <h2>Do this week <small>${todo.length} to do</small></h2>
      ${todo.length ? html`<ul class="rows todo">${todo.map((it, i) => html`
        <li><span class="dot ${it.kind}" aria-hidden="true">${it.mark}</span>
          <div class="grow"><b>${it.title}</b><span>${it.detail}</span>
          ${it.act ? (it.act.act === 'link' ? html`<div><a class="small" href="${it.act.href}">${it.act.label} →</a></div>` : html`<div style="margin-top:6px"><button class="mini" data-todo="${i}">${it.act.label}</button></div>`) : ''}</div></li>`)}</ul>`
        : html`<p class="muted">Nothing needs you this week. Bills are paid or on autopay, and every line is under its limit.</p>`}
    </section>

    <section class="card">
      <h2>Bills, next 14 days <a href="#/bills">Calendar</a></h2>
      <ul class="rows tight">${upcoming.slice(0, 7).map((u) => html`
        <li><div class="grow"><b class="one">${u.bill.name}</b><div class="small muted">${dayLabel(u.date)} · ${u.paid ? html`<span class="st good">paid</span>` : u.bill.autopay ? 'autopay' : html`<span class="st warn">pay by hand</span>`}</div></div>
        <span class="amt">${fmt(u.bill.amount)}</span></li>`)}</ul>
      <p class="small muted" style="margin:8px 0 0">${upcoming.length} bills, ${fmt(upcoming.reduce((s, u) => s + u.bill.amount, 0))} in all.</p>
    </section>

    <div class="stack">
      <section class="card">
        <h2>Lines to watch <a href="#/budget">Budget</a></h2>
        <ul class="rows tight">${watch.slice(0, 5).map(({ c, used }) => html`
          <li><div class="grow"><div style="display:flex;justify-content:space-between;gap:8px"><b class="small">${c.name}</b><span class="small num">${fmt(used, { whole: true })} / ${fmt(c.limit, { whole: true })}</span></div>${bar(used, c.limit)}</div></li>`)}</ul>
      </section>
      <section class="card">
        <h2>Jars <a href="#/jars">All ${state.jars.length}</a></h2>
        <ul class="rows tight">${state.jars.filter((j) => j.due).sort((a, b) => (a.due < b.due ? -1 : 1)).slice(0, 3).map((j) => html`
          <li><div class="grow"><div style="display:flex;justify-content:space-between;gap:8px"><b class="small">${j.name}</b><span class="small num">${fmt(j.saved, { whole: true })} / ${fmt(j.target, { whole: true })}</span></div>
          <span class="bar"><i style="width:${Math.min(100, Math.round((j.saved / j.target) * 100))}%;background:#b86a35"></i></span></div></li>`)}</ul>
      </section>
    </div>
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
}

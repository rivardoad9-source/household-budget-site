// Money math for Copper Jar. Every amount is an integer number of cents; dates are 'YYYY-MM-DD' strings.
// Pure functions only (no DOM, no storage), so tests/money.test.mjs can check them under node:test.

export const toCents = (value) => Math.round(Number(String(value).replace(/[^0-9.\-]/g, '')) * 100) || 0;

export function fmt(cents, { sign = false, whole = false } = {}) {
  const neg = cents < 0;
  const abs = Math.abs(cents);
  const dollars = whole ? Math.round(abs / 100) : Math.floor(abs / 100);
  const body = dollars.toLocaleString('en-US') + (whole ? '' : '.' + String(abs % 100).padStart(2, '0'));
  return (neg ? '−' : sign ? '+' : '') + '$' + body;
}

export const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

// ---- dates -------------------------------------------------------------------------------------------------
export const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parse = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d || 1);
};
export const monthKey = (s) => s.slice(0, 7);
export const daysInMonth = (key) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m, 0).getDate();
};
export const addDays = (s, n) => {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const addMonths = (key, n) => {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return iso(d).slice(0, 7);
};
export const monthName = (key, style = 'long') =>
  parse(key + '-01').toLocaleString('en-US', { month: style, year: 'numeric' });
export const dayLabel = (s) => parse(s).toLocaleString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);

// The date a bill falls on in a month (day 31 in a 30-day month lands on the 30th).
export const billDate = (bill, key) => `${key}-${String(Math.min(bill.day, daysInMonth(key))).padStart(2, '0')}`;

// Paydays of one income between two dates (inclusive). cadence: 'biweekly' from anchor, or 'monthly' on anchor's day.
export function paydays(income, from, to) {
  const out = [];
  if (income.cadence === 'biweekly') {
    // Step from the anchor payday to the first one on or after `from`, backwards too when `from` is earlier.
    const gap = daysBetween(income.anchor, from);
    let d = addDays(income.anchor, Math.floor(gap / 14) * 14);
    while (d < from) d = addDays(d, 14);
    for (; d <= to; d = addDays(d, 14)) out.push(d);
  } else {
    const day = Number(income.anchor.slice(8, 10));
    for (let key = monthKey(from); key <= monthKey(to); key = addMonths(key, 1)) {
      const d = billDate({ day }, key);
      if (d >= from && d <= to) out.push(d);
    }
  }
  return out;
}

// ---- month totals ------------------------------------------------------------------------------------------
export const inMonth = (txns, key) => txns.filter((t) => t.date.startsWith(key));

export function spentByCategory(txns, key) {
  const map = {};
  for (const t of inMonth(txns, key)) if (t.amount < 0) map[t.cat] = (map[t.cat] || 0) - t.amount;
  return map;
}

export function monthTotals(txns, key) {
  let income = 0;
  let spent = 0;
  for (const t of inMonth(txns, key)) t.amount > 0 ? (income += t.amount) : (spent -= t.amount);
  return { income, spent, net: income - spent, rate: income ? Math.round(((income - spent) / income) * 100) : 0 };
}

// Income the household expects in a month: paychecks already in the register plus paydays still to come.
export function expectedIncome(state, key, today) {
  const received = inMonth(state.txns, key).filter((t) => t.amount > 0 && t.date <= today).reduce((s, t) => s + t.amount, 0);
  const start = today >= `${key}-01` ? addDays(today, 1) : `${key}-01`;
  const end = `${key}-${daysInMonth(key)}`;
  let coming = 0;
  for (const inc of state.incomes) coming += paydays(inc, start, end).length * inc.amount;
  return { received, coming, total: received + coming };
}

// ---- the overview's two headline numbers ------------------------------------------------------------------
// afterBills: the month's income minus every bill and every planned jar deposit: what is left for everyday spending.
// safeThisWeek: the everyday money for the next 7 days, as two parts that add up to it exactly:
//   thisPart: days of this month in the week × this month's even daily share (all of `left` when the month ends
//             inside the week), and nextPart: the week's days in next month × next month's daily share.
export function spendingPlan(state, today) {
  const key = monthKey(today);
  const income = expectedIncome(state, key, today).total;
  const bills = state.bills.reduce((s, b) => s + b.amount, 0);
  const jars = state.jars.reduce((s, j) => s + (j.monthly || 0), 0);
  const afterBills = income - bills - jars;
  const billCats = new Set(state.bills.map((b) => b.cat));
  const flexSpent = inMonth(state.txns, key)
    .filter((t) => t.amount < 0 && !billCats.has(t.cat) && t.cat !== 'savings')
    .reduce((s, t) => s - t.amount, 0);
  const left = afterBills - flexSpent;
  const daysLeft = daysInMonth(key) - Number(today.slice(8, 10)) + 1;
  const perDay = Math.max(0, Math.floor(left / daysLeft));
  // A week that runs past the month's end takes all of this month's remaining money plus next month's daily share.
  const weekDays = Math.min(7, daysLeft);
  // Both parts are whole dollars, so the headline and the two shown parts add up exactly on screen.
  const dollars = (c) => Math.max(0, Math.floor(c / 100) * 100);
  const thisPart = weekDays < 7 ? dollars(left) : dollars(perDay) * 7;
  let nextPerDay = 0;
  let nextPart = 0;
  if (weekDays < 7) {
    const next = addMonths(key, 1);
    const nextIncome = expectedIncome(state, next, today).total;
    nextPerDay = dollars((nextIncome - bills - jars) / daysInMonth(next));
    nextPart = nextPerDay * (7 - weekDays);
  }
  const safeThisWeek = thisPart + nextPart;
  const weekAvg = Math.floor(safeThisWeek / 7);
  const weekEnd = addDays(today, 6);
  return {
    income, bills, jars, afterBills, flexSpent, left, daysLeft, weekDays, perDay, nextPerDay,
    thisPart, nextPart, safeThisWeek, weekAvg, weekEnd,
  };
}

// ---- bills ---------------------------------------------------------------------------------------------------
export const isPaid = (state, bill, key) => (state.paid[bill.id] || []).includes(key);

export function upcomingBills(state, today, days = 14) {
  const end = addDays(today, days);
  const list = [];
  for (let key = monthKey(today); key <= monthKey(end); key = addMonths(key, 1)) {
    for (const b of state.bills) {
      const date = billDate(b, key);
      if (date >= today && date <= end) list.push({ bill: b, date, key, paid: isPaid(state, b, key) });
    }
  }
  return list.sort((a, b) => (a.date < b.date ? -1 : 1));
}

// ---- jars (sinking funds and goals) ------------------------------------------------------------------------
// What to put in each month from now on to reach the target by its due month (inclusive of this month).
export function jarNeed(jar, today) {
  const remaining = Math.max(0, jar.target - jar.saved);
  if (!jar.due) return { remaining, months: null, perMonth: 0, onTrack: true };
  const [ty, tm] = today.split('-').map(Number);
  const [dy, dm] = jar.due.split('-').map(Number);
  const months = Math.max(1, (dy - ty) * 12 + (dm - tm) + 1);
  const perMonth = Math.ceil(remaining / months);
  return { remaining, months, perMonth, onTrack: (jar.monthly || 0) >= perMonth };
}

// ---- debt payoff: snowball (smallest balance first) vs avalanche (highest rate first) ----------------------
export function payoff(debts, extra, method, maxMonths = 600) {
  const live = debts.map((d) => ({ ...d, bal: d.balance, interest: 0, doneMonth: null }));
  const order = [...live].sort((a, b) =>
    method === 'avalanche' ? b.apr - a.apr || a.bal - b.bal : a.bal - b.bal || b.apr - a.apr,
  );
  const budget = live.reduce((s, d) => s + d.min, 0) + extra;
  const series = [live.reduce((s, d) => s + d.bal, 0)];
  let month = 0;
  let totalInterest = 0;
  while (live.some((d) => d.bal > 0) && month < maxMonths) {
    month++;
    for (const d of live) {
      if (d.bal <= 0) continue;
      const i = Math.round((d.bal * d.apr) / 1200);
      d.bal += i;
      d.interest += i;
      totalInterest += i;
    }
    let pool = budget;
    for (const d of live) {
      if (d.bal <= 0) continue;
      const pay = Math.min(d.min, d.bal, pool);
      d.bal -= pay;
      pool -= pay;
    }
    for (const d of order) {
      if (pool <= 0) break;
      if (d.bal <= 0) continue;
      const pay = Math.min(d.bal, pool);
      d.bal -= pay;
      pool -= pay;
    }
    for (const d of live) if (d.bal <= 0 && d.doneMonth === null) d.doneMonth = month;
    series.push(live.reduce((s, d) => s + Math.max(0, d.bal), 0));
  }
  return {
    months: month,
    totalInterest,
    order: order.map((d) => ({ id: d.id, name: d.name, doneMonth: d.doneMonth })),
    series,
    finished: live.every((d) => d.bal <= 0),
  };
}

// ---- cash forecast ------------------------------------------------------------------------------------------
// Day-by-day checking balance: paydays in, bills out, everyday spending at the plan's daily rate.
export function forecast(state, today, days, dailySpend) {
  const end = addDays(today, days);
  const events = {};
  const add = (date, label, amount) => (events[date] ||= []).push({ label, amount });
  for (const inc of state.incomes) for (const d of paydays(inc, addDays(today, 1), end)) add(d, inc.name, inc.amount);
  for (let key = monthKey(today); key <= monthKey(end); key = addMonths(key, 1)) {
    for (const b of state.bills) {
      const d = billDate(b, key);
      if (d > today && d <= end && !isPaid(state, b, key)) add(d, b.name, -b.amount);
    }
    for (const j of state.jars) {
      const d = `${key}-02`;
      if (j.monthly && d > today && d <= end) add(d, `${j.name} jar`, -j.monthly);
    }
  }
  let bal = state.checking;
  const points = [{ date: today, bal }];
  let low = { date: today, bal };
  for (let i = 1; i <= days; i++) {
    const date = addDays(today, i);
    bal -= dailySpend;
    for (const e of events[date] || []) bal += e.amount;
    points.push({ date, bal });
    if (bal < low.bal) low = { date, bal };
  }
  return { points, low, events };
}

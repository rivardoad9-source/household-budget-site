// Checks for app/js/money.js and the sample household: run with `node --test tests/`.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addMonths, billDate, expectedIncome, fmt, jarNeed, paydays, payoff, spendingPlan, toCents, forecast, upcomingBills,
} from '../app/js/money.js';
import { makeSample } from '../app/js/seed.js';

test('fmt and toCents round-trip dollars and cents', () => {
  assert.equal(fmt(123456), '$1,234.56');
  assert.equal(fmt(-5), '−$0.05');
  assert.equal(fmt(250000, { whole: true }), '$2,500');
  assert.equal(fmt(1999, { sign: true }), '+$19.99');
  assert.equal(toCents('42.50'), 4250);
  assert.equal(toCents('$1,200'), 120000);
  assert.equal(toCents(''), 0);
});

test('billDate clamps day 31 to short months; addMonths crosses years', () => {
  assert.equal(billDate({ day: 31 }, '2026-02'), '2026-02-28');
  assert.equal(billDate({ day: 5 }, '2026-11'), '2026-11-05');
  assert.equal(addMonths('2026-11', 2), '2027-01');
  assert.equal(addMonths('2026-01', -1), '2025-12');
});

test('biweekly paydays step 14 days, also before the anchor date', () => {
  const dana = { cadence: 'biweekly', anchor: '2026-01-09', amount: 1 };
  assert.deepEqual(paydays(dana, '2026-11-01', '2026-11-30'), ['2026-11-13', '2026-11-27']);
  assert.deepEqual(paydays(dana, '2025-12-01', '2025-12-31'), ['2025-12-12', '2025-12-26']);
  assert.deepEqual(paydays(dana, '2026-10-01', '2026-10-31'), ['2026-10-02', '2026-10-16', '2026-10-30']);
  const theo = { cadence: 'monthly', anchor: '2026-01-01', amount: 1 };
  assert.deepEqual(paydays(theo, '2026-11-02', '2027-01-15'), ['2026-12-01', '2027-01-01']);
});

test('the sample household plans every dollar of a two-paycheck month', () => {
  const s = makeSample('2026-11-28');
  const income = expectedIncome(s, '2026-11', '2026-11-28').total;
  const planned = s.categories.reduce((t, c) => t + c.limit, 0);
  assert.equal(income, toCents(2 * 2180 + 2960));
  assert.equal(planned, income);
  // Each bill line's limit is exactly the bills on it, and jar deposits match the jars.
  for (const c of s.categories.filter((c) => s.bills.some((b) => b.cat === c.id))) {
    assert.equal(c.limit, s.bills.filter((b) => b.cat === c.id).reduce((t, b) => t + b.amount, 0), c.id);
  }
  assert.equal(s.categories.find((c) => c.id === 'savings').limit, s.jars.reduce((t, j) => t + j.monthly, 0));
});

test('the sample is the same on every visit and covers 12 months', () => {
  const a = makeSample('2026-11-28');
  const b = makeSample('2026-11-28');
  assert.deepEqual(a, b);
  const months = new Set(a.txns.map((t) => t.date.slice(0, 7)));
  assert.equal(months.size, 12);
  assert.ok(a.txns.every((t) => t.date <= '2026-11-28'));
});

test('spendingPlan: after bills = income − bills − jars; safe-to-spend spans into next month', () => {
  const s = makeSample('2026-11-28');
  const p = spendingPlan(s, '2026-11-28');
  assert.equal(p.afterBills, p.income - p.bills - p.jars);
  assert.equal(p.left, p.afterBills - p.flexSpent);
  assert.equal(p.daysLeft, 3);
  // The headline is exactly its two shown parts: everything left in November, plus 4 days of December.
  assert.equal(p.thisPart, Math.floor(p.left / 100) * 100);
  assert.equal(p.nextPart, p.nextPerDay * 4);
  assert.equal(p.safeThisWeek, p.thisPart + p.nextPart);
  // Whole dollars, so "$718 + $356 = $1,074" is exact as printed.
  for (const v of [p.thisPart, p.nextPart, p.safeThisWeek]) assert.equal(v % 100, 0);
  assert.equal(p.weekEnd, '2026-12-04');
  // Mid-month the week is seven days of this month's even share.
  const mid = spendingPlan(s, '2026-11-10');
  assert.equal(mid.nextPart, 0);
  assert.equal(mid.safeThisWeek, Math.floor(mid.perDay / 100) * 100 * 7);
});

test('upcomingBills lists unpaid Dec bills after month end', () => {
  const s = makeSample('2026-11-28');
  const list = upcomingBills(s, '2026-11-28', 7);
  // Seven days on from 28 Nov reaches 5 Dec, the club's due day.
  assert.deepEqual(list.map((u) => u.bill.id), ['student', 'rent', 'water', 'club']);
  assert.equal(list[0].paid, true);
  assert.equal(list[1].paid, false);
});

test('jarNeed spreads what is left over the months to the due date', () => {
  const jar = { target: 34000, saved: 21000, monthly: 4000, due: '2027-03' };
  const need = jarNeed(jar, '2026-11-28');
  assert.equal(need.months, 5);
  assert.equal(need.perMonth, 2600);
  assert.equal(need.onTrack, true);
});

test('payoff: avalanche pays less interest than snowball; both clear every debt', () => {
  const s = makeSample('2026-11-28');
  const snow = payoff(s.debts, 15000, 'snowball');
  const aval = payoff(s.debts, 15000, 'avalanche');
  assert.ok(snow.finished && aval.finished);
  assert.ok(aval.totalInterest <= snow.totalInterest);
  assert.equal(snow.order[0].id, 'ortho');
  assert.equal(aval.order[0].id, 'storecard');
  const none = payoff(s.debts, 0, 'avalanche');
  assert.ok(none.months > aval.months);
  // One debt, no interest: 1,000 at 100/month is 10 months.
  assert.equal(payoff([{ id: 'a', name: 'a', balance: 100000, apr: 0, min: 10000 }], 0, 'snowball').months, 10);
});

test('forecast adds paydays and takes bills on their dates', () => {
  const s = makeSample('2026-11-28');
  const f = forecast(s, '2026-11-28', 10, 0);
  const dec1 = f.points.find((p) => p.date === '2026-12-01');
  const nov30 = f.points.find((p) => p.date === '2026-11-30');
  assert.equal(dec1.bal - nov30.bal, toCents(2960) - toCents(2150) - 0);
  assert.equal(f.points.length, 11);
});

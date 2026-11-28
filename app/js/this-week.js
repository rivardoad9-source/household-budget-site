// "Do this week": the short list of things that need a person this week, worked out from the household's own
// numbers. Each item carries the one action that settles it (data-act on a button the overview wires up).
import { addDays, dayLabel, fmt, jarNeed, monthKey, monthName, paydays, pct, spentByCategory, upcomingBills } from './money.js';

export function thisWeek(state, today, plan, max = 5) {
  const items = [];
  const key = monthKey(today);
  const weekEnd = addDays(today, 6);

  for (const u of upcomingBills(state, today, 7)) {
    if (u.paid || u.bill.autopay) continue;
    items.push({
      kind: 'bill', mark: '$',
      title: `Pay ${u.bill.name}: ${fmt(u.bill.amount)}`,
      detail: `Due ${dayLabel(u.date)}. Not on autopay, so it waits for you.`,
      act: { label: 'Mark paid', act: 'pay', bill: u.bill.id, key: u.key },
    });
  }

  const spent = spentByCategory(state.txns, key);
  const billCats = new Set(state.bills.map((b) => b.cat));
  const flex = state.categories.filter((c) => !billCats.has(c.id) && c.group !== 'Savings');
  const roomOf = (c) => c.limit - (spent[c.id] || 0);
  for (const c of flex) {
    const used = spent[c.id] || 0;
    if (c.limit <= 0 || used < c.limit * 0.9) continue;
    // Cover the overspend plus a tenth of the limit as room for the rest of the month, rounded up to $5.
    const need = Math.ceil((Math.max(used - c.limit, 0) + c.limit * 0.1) / 500) * 500;
    const donor = flex.filter((d) => d.id !== c.id && roomOf(d) >= need).sort((a, b) => roomOf(b) - roomOf(a))[0];
    items.push({
      kind: 'over', mark: '!',
      title: `${c.name} is at ${pct(used, c.limit)}% of its ${fmt(c.limit, { whole: true })}`,
      detail: donor
        ? `${fmt(used)} spent with ${plan.daysLeft} days to go. ${donor.name} has ${fmt(roomOf(donor), { whole: true })} unused.`
        : `${fmt(used)} spent with ${plan.daysLeft} days to go. Hold off until the 1st.`,
      act: donor ? { label: `Move ${fmt(need, { whole: true })} from ${donor.name.split(' ')[0]}`, act: 'move', from: donor.id, to: c.id, amount: need } : null,
    });
  }

  for (const j of state.jars) {
    const need = jarNeed(j, today);
    if (need.onTrack || !need.months || need.months > 2) continue;
    const gap = need.perMonth - (j.monthly || 0);
    items.push({
      kind: 'jar', mark: '◔',
      title: `${j.name} needs ${fmt(need.remaining, { whole: true })} by ${monthName(j.due, 'short')}`,
      detail: `Usual deposit is ${fmt(j.monthly, { whole: true })}; top it up by ${fmt(gap, { whole: true })} to be ready.`,
      act: { label: `Add ${fmt(gap, { whole: true })}`, act: 'jar', jar: j.id, amount: gap },
    });
  }

  for (const inc of state.incomes) {
    const next = paydays(inc, addDays(today, 1), weekEnd)[0];
    if (!next) continue;
    const sameDay = state.bills.filter((b) => b.day === Number(next.slice(8, 10)));
    items.push({
      kind: 'pay', mark: '+',
      title: `${inc.name.split(' — ')[0]}'s pay lands ${dayLabel(next)}: ${fmt(inc.amount)}`,
      detail: sameDay.length
        ? `${sameDay.map((b) => b.name.split(' — ')[0]).join(' and ')} (${fmt(sameDay.reduce((s, b) => s + b.amount, 0))}) goes out the same day.`
        : 'Nothing big leaves that day.',
      act: { label: 'See paycheck plan', act: 'link', href: '#/paycheck' },
    });
  }
  // Most pressing first: overspent lines, bills to pay by hand, jars running late, paydays; at most two of a
  // kind so one busy week of takeout does not hide the rent.
  const rank = { over: 0, bill: 1, jar: 2, pay: 3 };
  const seen = {};
  return items
    .sort((a, b) => rank[a.kind] - rank[b.kind])
    .filter((it) => (seen[it.kind] = (seen[it.kind] || 0) + 1) <= 2)
    .slice(0, max);
}

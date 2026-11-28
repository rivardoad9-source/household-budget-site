// Every change a control can make to the household, in one place, so pages stay thin and the money moves the
// same way wherever a button lives. Each one saves through store.update(), which redraws the open page.
import { billDate, fmt, monthKey } from './money.js';
import { state, today, uid, update } from './store.js';

export function addTxn({ date, payee, cat, amount, note = '' }) {
  update((s) => {
    s.txns.unshift({ id: uid('t'), date, payee, cat, amount, note });
    s.txns.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    s.checking += amount;
  });
}

export function deleteTxn(id) {
  const t = state.txns.find((x) => x.id === id);
  if (!t) return null;
  update((s) => {
    s.txns = s.txns.filter((x) => x.id !== id);
    s.checking -= t.amount;
  });
  return t;
}

export function markPaid(billId, key) {
  const bill = state.bills.find((b) => b.id === billId);
  const date = billDate(bill, key) < today() ? billDate(bill, key) : today();
  update((s) => {
    (s.paid[billId] ||= []).push(key);
    const txn = { id: uid('t'), date, payee: bill.name, cat: bill.cat, amount: -bill.amount, note: 'Marked paid', bill: billId, key };
    s.txns.unshift(txn);
    s.txns.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    s.checking -= bill.amount;
  });
  return `${bill.name} marked paid: ${fmt(bill.amount)} out of checking.`;
}

export function unmarkPaid(billId, key) {
  const bill = state.bills.find((b) => b.id === billId);
  update((s) => {
    s.paid[billId] = (s.paid[billId] || []).filter((k) => k !== key);
    const i = s.txns.findIndex((t) => t.bill === billId && t.key === key);
    if (i >= 0) {
      s.checking -= s.txns[i].amount;
      s.txns.splice(i, 1);
    }
  });
  return `${bill.name} is unpaid again.`;
}

// Move part of one category's monthly limit to another; the total plan stays the same.
export function moveMoney(from, to, amount) {
  if (!(amount > 0) || from === to) return 'Pick two different lines and an amount above $0.';
  const a = state.categories.find((c) => c.id === from);
  const b = state.categories.find((c) => c.id === to);
  const moved = Math.min(amount, a.limit);
  update((s) => {
    s.categories.find((c) => c.id === from).limit -= moved;
    s.categories.find((c) => c.id === to).limit += moved;
    s.moves.unshift({ date: today(), from, to, amount: moved });
  });
  return `Moved ${fmt(moved)} from ${a.name} to ${b.name}.`;
}

export function setLimit(catId, cents) {
  update((s) => (s.categories.find((c) => c.id === catId).limit = Math.max(0, cents)));
}

export function addToJar(jarId, cents) {
  const jar = state.jars.find((j) => j.id === jarId);
  update((s) => {
    const j = s.jars.find((x) => x.id === jarId);
    j.saved = Math.max(0, j.saved + cents);
    s.txns.unshift({ id: uid('t'), date: today(), payee: `${cents >= 0 ? 'To' : 'From'} ${jar.name} jar`, cat: 'savings', amount: -cents, note: 'Jar transfer' });
    s.checking -= cents;
  });
  return cents >= 0 ? `Added ${fmt(cents)} to ${jar.name}.` : `Took ${fmt(-cents)} out of ${jar.name}.`;
}

export const thisMonth = () => monthKey(today());

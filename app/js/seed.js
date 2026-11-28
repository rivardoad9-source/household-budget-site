// The sample household Copper Jar opens with: the Marlowes (Dana, Theo, Iris 9 and Jonah 6), renting in a mid-size
// town, two incomes. Twelve months of register up to today, made by a seeded generator so every figure is
// repeatable and the months add up: paychecks, every bill on its due day, weekly groceries, jar deposits, the rest.
import { addMonths, billDate, daysInMonth, iso, monthKey, parse, paydays } from './money.js';

const $ = (dollars) => Math.round(dollars * 100);

export const categories = [
  { id: 'housing', name: 'Rent', group: 'Needs', limit: $(2150) },
  { id: 'utilities', name: 'Power, gas & water', group: 'Needs', limit: $(190) },
  { id: 'connect', name: 'Phone & internet', group: 'Needs', limit: $(125) },
  { id: 'insurance', name: 'Car & renters insurance', group: 'Needs', limit: $(148) },
  { id: 'childcare', name: 'After-school club', group: 'Needs', limit: $(480) },
  { id: 'debt', name: 'Debt payments', group: 'Needs', limit: $(619) },
  { id: 'groceries', name: 'Groceries', group: 'Needs', limit: $(1120) },
  { id: 'transport', name: 'Fuel & transit', group: 'Needs', limit: $(280) },
  { id: 'health', name: 'Health & pharmacy', group: 'Needs', limit: $(140) },
  { id: 'kids', name: 'Kids & school', group: 'Wants', limit: $(200) },
  { id: 'household', name: 'Household & toiletries', group: 'Wants', limit: $(160) },
  { id: 'dining', name: 'Dining & takeout', group: 'Wants', limit: $(240) },
  { id: 'fun', name: 'Fun & outings', group: 'Wants', limit: $(200) },
  { id: 'subs', name: 'Subscriptions', group: 'Wants', limit: $(46) },
  { id: 'gifts', name: 'Gifts & giving', group: 'Wants', limit: $(120) },
  { id: 'personal', name: 'Pocket money (Dana & Theo)', group: 'Wants', limit: $(240) },
  { id: 'misc', name: 'Everything else', group: 'Wants', limit: $(72) },
  { id: 'savings', name: 'Jar deposits', group: 'Savings', limit: $(790) },
];

// `short` is the label a calendar cell has room for.
export const bills = [
  { id: 'rent', name: 'Rent — Alder Court', short: 'Rent', amount: $(2150), day: 1, cat: 'housing', autopay: false },
  { id: 'water', name: 'Water & sewer', short: 'Water', amount: $(64), day: 3, cat: 'utilities', autopay: false },
  { id: 'club', name: 'After-school club', short: 'Club', amount: $(480), day: 5, cat: 'childcare', autopay: false },
  { id: 'ortho', name: 'Orthodontist plan (Iris)', short: 'Ortho', amount: $(40), day: 8, cat: 'debt', autopay: true },
  { id: 'internet', name: 'FiberRiver internet', short: 'Internet', amount: $(70), day: 9, cat: 'connect', autopay: true },
  { id: 'carloan', name: 'Car loan — Westbank', short: 'Car loan', amount: $(289), day: 12, cat: 'debt', autopay: true },
  { id: 'energy', name: 'Northline power & gas', short: 'Power', amount: $(126), day: 14, cat: 'utilities', autopay: true },
  { id: 'subs', name: 'Streaming & cloud', short: 'Streams', amount: $(46), day: 16, cat: 'subs', autopay: true },
  { id: 'phones', name: 'Phones (2 lines)', short: 'Phones', amount: $(55), day: 18, cat: 'connect', autopay: true },
  { id: 'storecard', name: 'HomeBase card minimum', short: 'HomeBase', amount: $(35), day: 20, cat: 'debt', autopay: false },
  { id: 'insure', name: 'Car & renters insurance', short: 'Insure', amount: $(148), day: 22, cat: 'insurance', autopay: true },
  { id: 'visa', name: 'Visa card minimum', short: 'Visa', amount: $(75), day: 25, cat: 'debt', autopay: false },
  { id: 'student', name: 'Student loan', short: 'Student', amount: $(180), day: 28, cat: 'debt', autopay: true },
];

export const incomes = [
  { id: 'dana', name: 'Dana — Riverbend Dental', amount: $(2180), cadence: 'biweekly', anchor: '2026-01-09' },
  { id: 'theo', name: 'Theo — Spoke & Gear', amount: $(2960), cadence: 'monthly', anchor: '2026-01-01' },
];

const jars = (today) => {
  const y = Number(today.slice(0, 4));
  return [
    { id: 'emergency', name: 'Emergency fund', kind: 'goal', target: $(15000), saved: $(6420), monthly: $(300), due: null, note: 'Three months of needs. Only for job loss, health or a broken car.' },
    { id: 'holidays', name: 'Holidays & birthdays', kind: 'sinking', target: $(1200), saved: $(1050), monthly: $(100), due: `${y}-12`, note: 'Gifts, the December meal, four birthdays.' },
    { id: 'lake', name: 'Summer week at the lake', kind: 'goal', target: $(2400), saved: $(900), monthly: $(180), due: `${y + 1}-07`, note: 'Cabin $1,400, fuel and food $1,000.' },
    { id: 'car', name: 'Car repairs & tyres', kind: 'sinking', target: $(1500), saved: $(620), monthly: $(120), due: `${y + 1}-06`, note: 'Tyres due at 60k miles, plus the 2-year service.' },
    { id: 'school', name: 'Back to school', kind: 'sinking', target: $(600), saved: $(240), monthly: $(50), due: `${y + 1}-08`, note: 'Shoes, bags, supplies and the fees letter.' },
    { id: 'rego', name: 'Car registration', kind: 'sinking', target: $(340), saved: $(210), monthly: $(40), due: `${y + 1}-03`, note: 'Paid once a year in March.' },
  ];
};

const debts = [
  { id: 'ortho', name: 'Orthodontist plan (Iris)', balance: $(480), apr: 0, min: $(40) },
  { id: 'storecard', name: 'HomeBase store card', balance: $(640), apr: 26.9, min: $(35) },
  { id: 'visa', name: 'Visa card', balance: $(3260), apr: 22.9, min: $(75) },
  { id: 'carloan', name: 'Car loan — Westbank', balance: $(9840), apr: 6.9, min: $(289) },
  { id: 'student', name: 'Student loan', balance: $(7900), apr: 5.4, min: $(180) },
];

// Everyday spending: payee, category, [low, high] dollars, times a month.
const everyday = [
  ['Fernhill Market', 'groceries', [196, 238], 4],
  ['Corner Grocer', 'groceries', [22, 46], 3],
  ['Kestrel Fuel', 'transport', [46, 61], 4],
  ['Metro transit card', 'transport', [40, 40], 1],
  ['Willow Pharmacy', 'health', [14, 48], 2],
  ['HomeBase Supply', 'household', [26, 58], 2],
  ['Lotus Noodle Bar', 'dining', [34, 52], 2],
  ['Pizza Fiore', 'dining', [31, 44], 2],
  ['Café Marigold', 'dining', [12, 24], 2],
  ['Harbor Cinema', 'fun', [38, 54], 1],
  ['Lane 9 Bowling', 'fun', [42, 60], 1],
  ['Swim lessons — Aquatic Centre', 'kids', [60, 60], 1],
  ['Oak Street Elementary', 'kids', [12, 35], 2],
  ['Pocket money — Dana', 'personal', [40, 60], 2],
  ['Pocket money — Theo', 'personal', [35, 55], 2],
  ['Gift — birthday party', 'gifts', [20, 35], 1],
  ['Hardware Haven', 'misc', [15, 42], 2],
  ['Post office & parking', 'misc', [8, 19], 2],
];

// A small seeded generator (mulberry32) so the sample is the same on every visit.
function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeSample(today) {
  const rand = rng(20261126);
  const between = (lo, hi) => Math.round((lo + rand() * (hi - lo)) * 100);
  const txns = [];
  const paid = {};
  let n = 0;
  const add = (date, payee, cat, amount, note = '') => txns.push({ id: 't' + ++n, date, payee, cat, amount, note });
  const first = addMonths(monthKey(today), -11);

  for (let key = first; key <= monthKey(today); key = addMonths(key, 1)) {
    const last = `${key}-${daysInMonth(key)}`;
    const until = last < today ? last : today;
    for (const inc of incomes) for (const d of paydays(inc, `${key}-01`, until)) add(d, inc.name, 'income', inc.amount, 'Paycheck');
    for (const b of bills) {
      const d = billDate(b, key);
      if (d <= until) {
        add(d, b.name, b.cat, -b.amount, b.autopay ? 'Autopay' : 'Paid by hand');
        (paid[b.id] ||= []).push(key);
      }
    }
    if (`${key}-02` <= until) add(`${key}-02`, 'Monthly jar deposits', 'savings', -$(790), 'Six jars, see Jars & goals');
    const month = Number(key.slice(5, 7));
    const span = Number(until.slice(8, 10));
    const share = span / daysInMonth(key);
    for (const [payee, cat, [lo, hi], times] of everyday) {
      let count = Math.round(times * share);
      if (cat === 'dining' && key === monthKey(today)) count = Math.max(count, times); // a heavy takeout month
      for (let i = 0; i < count; i++) {
        const day = 1 + Math.floor(((i + rand() * 0.9) / Math.max(1, count)) * span);
        add(`${key}-${String(Math.min(day, span)).padStart(2, '0')}`, payee, cat, -between(lo, hi));
      }
    }
    // This month: Theo's birthday dinner tips takeout over its limit, which the overview then offers to cover.
    if (key === monthKey(today) && span >= 8) add(`${key}-${String(span - 6).padStart(2, '0')}`, 'Lotus Noodle Bar — Theo’s birthday', 'dining', -$(68.4));
    // The year's lumpy months, paid from the jar saved for them.
    if (month === 12 && `${key}-12` <= until) add(`${key}-12`, 'Toy Barn — holiday gifts', 'gifts', -$(486), 'From the Holidays jar');
    if (month === 8 && `${key}-20` <= until) add(`${key}-20`, 'Back-to-school shop', 'kids', -$(412), 'From the Back to school jar');
    if (month === 7 && `${key}-15` <= until) add(`${key}-15`, 'Pinecrest cabins', 'fun', -$(1380), 'From the Lake jar');
    if (month === 3 && `${key}-08` <= until) add(`${key}-08`, 'State car registration', 'transport', -$(328), 'From the Car registration jar');
    if (month === 5 && `${key}-17` <= until) add(`${key}-17`, 'Meridian Auto — brakes', 'transport', -$(540), 'From the Car repairs jar');
  }
  txns.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  return {
    version: 1,
    household: { name: 'The Marlowe household', people: 'Dana, Theo, Iris (9) and Jonah (6)', checkin: 'Sunday' },
    categories: categories.map((c) => ({ ...c })),
    bills: bills.map((b) => ({ ...b })),
    incomes: incomes.map((i) => ({ ...i })),
    jars: jars(today),
    debts: debts.map((d) => ({ ...d })),
    txns,
    paid,
    moves: [],
    checking: $(1842.16),
    extraDebt: $(150),
    seeded: iso(parse(today)),
  };
}

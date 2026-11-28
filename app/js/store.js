// The household's data: one object kept in localStorage under one key. Pages read `state`, change it through
// `update()`, and every change is saved and announced so the open page can redraw. The sample household is
// imported only when nothing is saved yet, so it never weighs on a returning visit's first load.
// (It imports nothing itself, which keeps the money maths out of the first load too.)
const KEY = 'copperjar.household.v1';
const listeners = new Set();
export let state = null;

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export async function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && saved.version === 1) state = saved;
  } catch {
    state = null;
  }
  if (!state) await resetToSample();
  return state;
}

export async function resetToSample() {
  const { makeSample } = await import('./seed.js');
  state = makeSample(today());
  save();
}

export function replace(next) {
  state = next;
  save();
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked (private mode): the page keeps working for this visit.
  }
  for (const fn of listeners) fn(state);
}

export function update(change) {
  change(state);
  save();
}

export const onChange = (fn) => (listeners.add(fn), () => listeners.delete(fn));

export const cat = (id) => state.categories.find((c) => c.id === id) || { id, name: id === 'income' ? 'Income' : id, group: '' };
export const uid = (prefix) => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

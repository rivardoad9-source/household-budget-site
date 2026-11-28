// Hash routes (#/budget, #/transactions?cat=dining). Each page is its own module, fetched by a literal import()
// the first time it is opened, so the first load carries only the shell. A page module exports
// view(params) -> html and, optionally, wire(root, params) to attach its controls.
import { $, $$ } from './dom.js';
import { onChange } from './store.js';

export const routes = {
  overview: { label: 'Overview', load: () => import('./pages/overview.js') },
  budget: { label: 'Budget', load: () => import('./pages/budget.js') },
  transactions: { label: 'Spending', load: () => import('./pages/transactions.js') },
  bills: { label: 'Bills', load: () => import('./pages/bills.js') },
  jars: { label: 'Jars & goals', load: () => import('./pages/jars.js') },
  debt: { label: 'Debt plan', load: () => import('./pages/debt.js') },
  paycheck: { label: 'Paycheck plan', load: () => import('./pages/paycheck.js') },
  reports: { label: 'Reports', load: () => import('./pages/reports.js') },
  guides: { label: 'Guides', load: () => import('./pages/guides.js') },
  settings: { label: 'Settings', load: () => import('./pages/settings.js') },
};

export function current() {
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const name = routes[path] ? path : 'overview';
  return { name, params: Object.fromEntries(new URLSearchParams(query)) };
}

export const go = (name, params) =>
  (location.hash = '#/' + name + (params ? '?' + new URLSearchParams(params).toString() : ''));

let shown = '';
async function render() {
  const { name, params } = current();
  const page = await routes[name].load();
  const root = $('#view');
  const scrollKeep = shown === name ? window.scrollY : 0;
  root.innerHTML = page.view(params).__raw;
  page.wire?.(root, params);
  document.title = `${routes[name].label} · Copper Jar`;
  for (const a of $$('[data-route]')) a.toggleAttribute('aria-current', a.dataset.route === name);
  if (shown !== name) $('#view h1')?.focus({ preventScroll: true });
  window.scrollTo(0, scrollKeep);
  shown = name;
  $('#more-sheet').hidden = true;
}

export function start() {
  window.addEventListener('hashchange', () => {
    shown = '';
    render();
  });
  onChange(() => {
    shown = current().name;
    render();
  });
  render();
}

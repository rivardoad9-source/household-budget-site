// Entry point: draws the navigation (side rail on desktop, bottom bar + "More" sheet on a phone),
// loads the household from storage and hands over to the router.
import { $ } from './dom.js';
import { icon } from './icons.js';
import { routes, start } from './router.js';
import { load, state } from './store.js';

const link = (name, cls = '') =>
  `<a class="${cls}" href="#/${name}" data-route="${name}">${icon(name)}<span>${routes[name].label}</span></a>`;

function nav() {
  $('#rail-links').innerHTML = Object.keys(routes).map((n) => link(n)).join('');
  $('#tabbar').innerHTML =
    ['overview', 'budget', 'transactions', 'bills'].map((n) => link(n)).join('') +
    `<button type="button" id="more-btn" aria-controls="more-sheet">${icon('more')}<span>More</span></button>`;
  $('#more-sheet').innerHTML =
    '<p class="sheet-title">All pages</p>' + Object.keys(routes).map((n) => link(n, 'sheet-link')).join('');
  $('#more-btn').addEventListener('click', () => ($('#more-sheet').hidden = !$('#more-sheet').hidden));
}

nav();
await load();
$('#household-name').textContent = state.household.name;
start();

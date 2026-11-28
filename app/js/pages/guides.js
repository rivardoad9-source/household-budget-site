// Guides: short, practical how-tos for running a household budget, each tied to the page that does the work.
import { html, raw } from '../dom.js';

const guides = [
  {
    id: 'start', title: 'Your first budget in 30 minutes',
    body: `<ol>
      <li><b>Add up a normal month's take-home pay.</b> Paid every two weeks? Budget on two paychecks; the two months a year with a third paycheck become bonus months.</li>
      <li><b>List every bill with its due day</b> on the <a href="#/bills">Bills</a> page: rent, utilities, phones, insurance, minimum debt payments, childcare.</li>
      <li><b>Give the rest a line</b> on the <a href="#/budget">Budget</a> page: groceries, fuel, kids, a little fun, pocket money for each adult.</li>
      <li><b>Keep going until "Not yet given a job" reads $0.</b> Spare dollars go to a jar, not to "we'll see".</li>
      <li><b>Pick a check-in day.</b> Ten minutes, once a week (see below).</li></ol>`,
  },
  {
    id: 'weekly', title: 'The 10-minute Sunday check-in',
    body: `<ol>
      <li>Open <a href="#/overview">Overview</a> and read <b>Safe to spend this week</b> out loud. That is the number for the week.</li>
      <li>Work through <b>Do this week</b>: pay the bills that are not on autopay, top up a jar that is behind.</li>
      <li>Add any spending you missed on <a href="#/transactions">Spending</a>. Receipts in the car count.</li>
      <li>A line over its limit? <b>Move money</b> from one with room. Moving is not failing; it is the plan catching up with real life.</li></ol>`,
  },
  {
    id: 'jars', title: 'Sinking funds: annual costs in monthly bites',
    body: `<p>Car registration ($340 every March), holiday gifts, school shoes in August: these are not emergencies, they are bills that come once a year. Divide each by the months left and set that aside monthly.</p>
      <ul><li>$340 registration due in 4 months with $210 saved → $33 a month.</li>
      <li>$1,200 for December gifts and birthdays → $100 a month from January.</li></ul>
      <p>When the cost arrives, spend from the jar on <a href="#/jars">Jars</a>. The month's budget never notices.</p>`,
  },
  {
    id: 'debt', title: 'Snowball or avalanche?',
    body: `<p>Pay every minimum, then send all extra money to one debt. <b>Avalanche</b> picks the highest interest rate (cheapest overall). <b>Snowball</b> picks the smallest balance (fastest first win). The <a href="#/debt">Debt plan</a> page shows both with your own numbers; if they are close, choose the one you will stick with.</p>
      <p>Store cards at 25%+ go first in both plans here because they are small <i>and</i> expensive.</p>`,
  },
  {
    id: 'over', title: 'When a month goes over',
    body: `<ol><li>Stop and look at which line: <a href="#/reports">Reports</a> shows it against its limit.</li>
      <li>Cover it from a Wants line first (fun, dining, pocket money), then from "Everything else".</li>
      <li>Do not raid the emergency fund for a pizza month. It is for job loss, health and the car.</li>
      <li>If the same line goes over three months running, the limit is wrong: raise it and lower another.</li></ol>`,
  },
  {
    id: 'irregular', title: 'Irregular income or overtime',
    body: `<p>Budget on your lowest normal month. Anything above it goes to the <b>Emergency fund</b> until it holds three months of needs, then to goals. Check the <a href="#/paycheck">Paycheck plan</a>: it shows which bills each paycheck must cover before the next one lands.</p>`,
  },
  {
    id: 'emergency', title: 'How big should the emergency fund be?',
    body: `<p>Start with <b>$1,000</b>, enough for a car repair or a dentist bill. Then build to <b>three months of Needs</b> (rent, utilities, insurance, minimums, groceries, fuel). For the Marlowes that is about $15,000. Keep it in a separate savings account you do not see every day.</p>`,
  },
];

export function view() {
  return html`
  <div class="head"><div><p class="eyebrow">Guides</p><h1 tabindex="-1">Run the household money in plain steps</h1>
  <p>Seven short guides. Each one points to the page in Copper Jar that does the work.</p></div></div>
  <nav class="toc" aria-label="Guides">${guides.map((g) => html`<a href="#/guides" data-jump="${g.id}">${g.title}</a>`)}</nav>
  <div class="grid g2">${guides.map((g) => html`<article class="card guide" id="g-${g.id}"><h2>${g.title}</h2>${raw(g.body)}</article>`)}</div>`;
}

export function wire(root) {
  for (const a of root.querySelectorAll('[data-jump]')) {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const el = root.querySelector('#g-' + a.dataset.jump);
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 12);
      el.querySelector('h2').setAttribute('tabindex', '-1');
      el.querySelector('h2').focus({ preventScroll: true });
    });
  }
}

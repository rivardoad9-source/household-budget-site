// Settings: the household's name and check-in day, income sources, the checking balance, and the data itself:
// download a JSON backup, restore one, go back to the sample household, or start empty.
import { $, html, toast } from '../dom.js';
import { fmt, toCents } from '../money.js';
import { replace, resetToSample, state, today, update } from '../store.js';

export function view() {
  return html`
  <div class="head"><div><p class="eyebrow">Settings</p><h1 tabindex="-1">Household &amp; data</h1>
  <p>Everything is stored in this browser only. Download a backup to move it to another device.</p></div></div>

  <div class="grid g2">
    <section class="card">
      <h2>Household</h2>
      <form id="hh" class="stack">
        <label>Name<input name="name" value="${state.household.name}"></label>
        <label>Who lives here<input name="people" value="${state.household.people}"></label>
        <label>Weekly check-in day<select name="checkin">${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => html`<option ${d === state.household.checkin ? 'selected' : ''}>${d}</option>`)}</select></label>
        <label>Checking balance today ($)<input name="checking" inputmode="decimal" value="${(state.checking / 100).toFixed(2)}"></label>
        <button class="primary" type="submit">Save household</button>
      </form>
    </section>

    <section class="card">
      <h2>Income</h2>
      <form id="inc" class="stack">${state.incomes.map((i) => html`
        <div class="form"><label>Source<input name="n-${i.id}" value="${i.name}"></label>
        <label>Take-home ($)<input name="a-${i.id}" inputmode="decimal" value="${(i.amount / 100).toFixed(2)}"></label>
        <label>Paid<select name="c-${i.id}"><option value="biweekly" ${i.cadence === 'biweekly' ? 'selected' : ''}>Every 2 weeks</option><option value="monthly" ${i.cadence === 'monthly' ? 'selected' : ''}>Monthly</option></select></label>
        <label>A recent payday<input type="date" name="d-${i.id}" value="${i.anchor}"></label></div>`)}
        <button class="primary" type="submit">Save income</button>
      </form>
    </section>

    <section class="card">
      <h2>Backup</h2>
      <p class="small muted">${state.txns.length} entries, ${state.bills.length} bills, ${state.jars.length} jars, ${state.debts.length} debts.</p>
      <div class="actions"><button id="export" class="primary">Download backup (.json)</button>
      <label class="btn" style="color:var(--text)">Restore from file<input type="file" id="import" accept=".json,application/json" hidden></label></div>
    </section>

    <section class="card">
      <h2>Start over</h2>
      <p class="small muted">The Marlowes are a sample household so every page has real figures to show. Clear them when you are ready to enter your own.</p>
      <div class="actions"><button id="sample">Reload sample household</button><button id="blank" class="danger">Start empty</button></div>
    </section>
  </div>`;
}

export function wire(root) {
  const hh = $('#hh', root);
  hh.addEventListener('submit', (e) => {
    e.preventDefault();
    update((s) => {
      s.household = { name: hh.name.value.trim() || 'Our household', people: hh.people.value.trim(), checkin: hh.checkin.value };
      s.checking = toCents(hh.checking.value);
    });
    document.querySelector('#household-name').textContent = state.household.name;
    toast('Household saved.');
  });
  const inc = $('#inc', root);
  inc.addEventListener('submit', (e) => {
    e.preventDefault();
    update((s) => {
      for (const i of s.incomes) {
        i.name = inc[`n-${i.id}`].value.trim();
        i.amount = toCents(inc[`a-${i.id}`].value);
        i.cadence = inc[`c-${i.id}`].value;
        i.anchor = inc[`d-${i.id}`].value || i.anchor;
      }
    });
    toast(`Income saved: ${state.incomes.map((i) => fmt(i.amount)).join(' + ')} per payday.`);
  });
  $('#export', root).addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `copper-jar-backup-${today()}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Backup downloaded.');
  });
  $('#import', root).addEventListener('change', async (e) => {
    try {
      const data = JSON.parse(await e.target.files[0].text());
      if (data.version !== 1 || !Array.isArray(data.txns)) throw new Error('not a Copper Jar backup');
      replace(data);
      toast(`Restored ${data.txns.length} entries.`);
    } catch (err) {
      toast(`Could not restore: ${err.message}.`);
    }
  });
  $('#sample', root).addEventListener('click', async () => {
    await resetToSample();
    toast('Sample household reloaded.');
  });
  $('#blank', root).addEventListener('click', () => {
    if (!confirm('Delete every entry, bill, jar and debt on this device?')) return;
    replace({ ...state, household: { name: 'Our household', people: '', checkin: 'Sunday' }, txns: [], bills: [], jars: [], debts: [], paid: {}, moves: [], checking: 0, categories: state.categories.map((c) => ({ ...c, limit: 0 })) });
    toast('Started empty. Add income in Settings, then bills.');
  });
}

// Jars & goals: sinking funds for costs that come once a year (gifts, car registration, school) and goals
// (emergency fund, the lake week). Each jar shows how full it is, what to put in monthly to be ready on time,
// and buttons to add to it or take from it. A form starts a new jar.
import { addToJar } from '../actions.js';
import { $, html, toast } from '../dom.js';
import { fmt, jarNeed, monthName, pct, toCents } from '../money.js';
import { state, today, uid, update } from '../store.js';

function jarSvg(p) {
  const h = Math.round((Math.min(100, p) / 100) * 58);
  return `<svg viewBox="0 0 76 92" aria-hidden="true"><rect class="lid" x="20" y="4" width="36" height="9" rx="2"/>
  <clipPath id="c${p}"><path d="M24 16h28c7 5 12 11 12 20v42a8 8 0 0 1-8 8H20a8 8 0 0 1-8-8V36c0-9 5-15 12-20z"/></clipPath>
  <path class="glass" d="M24 16h28c7 5 12 11 12 20v42a8 8 0 0 1-8 8H20a8 8 0 0 1-8-8V36c0-9 5-15 12-20z"/>
  <rect class="fill" clip-path="url(#c${p})" x="10" y="${86 - h}" width="56" height="${h}"/>
  <text class="pctl" x="38" y="56" text-anchor="middle">${p}%</text></svg>`;
}

export function view() {
  const t = today();
  const total = state.jars.reduce((s, j) => s + j.saved, 0);
  const monthly = state.jars.reduce((s, j) => s + (j.monthly || 0), 0);
  const options = state.jars.map((j) => html`<option value="${j.id}">${j.name}</option>`);
  return html`
  <div class="head">
    <div><p class="eyebrow">Sinking funds &amp; goals</p><h1 tabindex="-1">Jars</h1>
    <p>Big yearly costs, split into monthly deposits so they never land as a surprise. ${fmt(total, { whole: true })} saved across ${state.jars.length} jars; ${fmt(monthly, { whole: true })} goes in each month on the 2nd.</p></div>
  </div>

  <div class="grid g3">${state.jars.map((j) => {
    const need = jarNeed(j, t);
    const p = pct(j.saved, j.target);
    return html`<section class="card jar">${{ __raw: jarSvg(Math.min(100, p)) }}
      <div class="stack">
        <div><span class="tag ${j.kind === 'goal' ? '' : 'copper'}">${j.kind === 'goal' ? 'Goal' : 'Sinking fund'}</span>
          ${j.due ? (need.onTrack ? html` <span class="tag good">On track</span>` : html` <span class="tag warn">Behind</span>`) : ''}</div>
        <h2>${j.name}</h2>
        <div class="num"><b>${fmt(j.saved, { whole: true })}</b> <span class="muted">of ${fmt(j.target, { whole: true })}</span></div>
        <p class="small muted" style="margin:0">${j.due ? `Needed by ${monthName(j.due, 'short')}: ${fmt(need.perMonth, { whole: true })}/month for ${need.months} months. You put in ${fmt(j.monthly, { whole: true })}.` : `No date. ${fmt(j.monthly, { whole: true })}/month; ${fmt(need.remaining, { whole: true })} to go, about ${j.monthly ? Math.ceil(need.remaining / j.monthly) : '∞'} months.`}</p>
        <p class="small" style="margin:0">${j.note}</p>
        <div class="actions"><button class="mini primary" data-jar="${j.id}" data-amt="${j.monthly || 2500}">+ ${fmt(j.monthly || 2500, { whole: true })}</button><button class="mini" data-jar="${j.id}" data-amt="-${2500}">Take out $25</button></div>
      </div></section>`;
  })}</div>

  <div class="grid g2" style="margin-top:16px">
    <section class="card">
      <h2>Add or spend from a jar</h2>
      <form id="jar-move" class="form">
        <label>Jar<select name="jar">${options}</select></label>
        <label>Amount ($)<input name="amount" inputmode="decimal" value="50" required></label>
        <label>Direction<select name="dir"><option value="in">Put in</option><option value="out">Take out to spend</option></select></label>
        <button class="primary" type="submit">Save</button>
      </form>
    </section>
    <section class="card">
      <h2>Start a new jar</h2>
      <form id="jar-new" class="form">
        <label>Name<input name="name" placeholder="e.g. New sofa" required></label>
        <label>Target ($)<input name="target" inputmode="decimal" placeholder="900" required></label>
        <label>By (month)<input name="due" type="month"></label>
        <button class="primary" type="submit">Create jar</button>
      </form>
    </section>
  </div>`;
}

export function wire(root) {
  for (const b of root.querySelectorAll('[data-jar][data-amt]')) b.addEventListener('click', () => toast(addToJar(b.dataset.jar, Number(b.dataset.amt))));
  const mv = $('#jar-move', root);
  mv.addEventListener('submit', (e) => {
    e.preventDefault();
    const cents = Math.abs(toCents(mv.amount.value));
    toast(addToJar(mv.jar.value, mv.dir.value === 'in' ? cents : -cents));
  });
  const nf = $('#jar-new', root);
  nf.addEventListener('submit', (e) => {
    e.preventDefault();
    const target = Math.abs(toCents(nf.target.value));
    const due = nf.due.value || null;
    const jar = { id: uid('j'), name: nf.name.value.trim(), kind: due ? 'sinking' : 'goal', target, saved: 0, monthly: 0, due, note: 'Started ' + today() + '.' };
    jar.monthly = jarNeed(jar, today()).perMonth || Math.ceil(target / 1200) * 100;
    update((s) => {
      s.jars.push(jar);
      s.categories.find((c) => c.id === 'savings').limit += jar.monthly;
    });
    toast(`${jar.name} jar started: ${fmt(jar.monthly, { whole: true })} a month gets you there.`);
  });
}

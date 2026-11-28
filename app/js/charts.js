// SVG charts drawn from numbers (no library): paired monthly bars, a multi-line chart, horizontal bars.
import { fmt } from './money.js';

const short = (cents) => {
  const d = Math.abs(cents) / 100;
  const s = d >= 1000 ? (d / 1000).toFixed(d >= 10000 ? 0 : 1) + 'k' : Math.round(d).toString();
  return (cents < 0 ? '−$' : '$') + s;
};

function ticks(max, n = 4) {
  const raw = max / n;
  const mag = 10 ** Math.floor(Math.log10(raw || 1));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || raw;
  const out = [];
  for (let v = 0; v <= max + step * 0.01; v += step) out.push(v);
  if (out[out.length - 1] < max) out.push(out[out.length - 1] + step);
  return out;
}

// Monthly pairs: [{label, a, b}] with a = income (steel), b = spending (copper).
export function pairedBars(rows, { w = 720, h = 240, a = 'Income', b = 'Spending' } = {}) {
  const pad = { l: 44, r: 8, t: 22, b: 26 };
  const max = Math.max(1, ...rows.flatMap((r) => [r.a, r.b]));
  const tk = ticks(max);
  const top = tk[tk.length - 1];
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;
  const slot = iw / rows.length;
  const bw = Math.min(16, slot * 0.34);
  const y = (v) => pad.t + ih - (v / top) * ih;
  let s = `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${a} and ${b} by month">`;
  for (const t of tk) s += `<line class="gridl" x1="${pad.l}" x2="${w - pad.r}" y1="${y(t)}" y2="${y(t)}"/><text x="${pad.l - 6}" y="${y(t) + 4}" text-anchor="end">${short(t)}</text>`;
  rows.forEach((r, i) => {
    const x = pad.l + slot * i + slot / 2;
    s += `<rect x="${x - bw - 1}" y="${y(r.a)}" width="${bw}" height="${pad.t + ih - y(r.a)}" rx="2" fill="#2f6788"><title>${r.label}: ${a} ${fmt(r.a)}</title></rect>`;
    s += `<rect x="${x + 1}" y="${y(r.b)}" width="${bw}" height="${pad.t + ih - y(r.b)}" rx="2" fill="#b86a35"><title>${r.label}: ${b} ${fmt(r.b)}</title></rect>`;
    s += `<text x="${x}" y="${h - 8}" text-anchor="middle">${r.label}</text>`;
  });
  s += `<rect x="${pad.l}" y="4" width="10" height="10" rx="2" fill="#2f6788"/><text x="${pad.l + 14}" y="13">${a}</text>`;
  s += `<rect x="${pad.l + 80}" y="4" width="10" height="10" rx="2" fill="#b86a35"/><text x="${pad.l + 94}" y="13">${b}</text>`;
  return s + '</svg>';
}

// Lines: [{name, color, values:[cents]}], x labels every `every` points.
export function lines(series, labels, { w = 720, h = 240, every = 1, zero = true } = {}) {
  const pad = { l: 52, r: 10, t: 24, b: 26 };
  const all = series.flatMap((s) => s.values);
  const max = Math.max(1, ...all);
  const min = zero ? Math.min(0, ...all) : Math.min(...all);
  const step = ticks(max - min)[1] || 1;
  const tk = [];
  for (let t = Math.floor(min / step) * step; t < max + step; t += step) tk.push(t);
  const lo = tk[0];
  const hi = tk[tk.length - 1];
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;
  const n = Math.max(2, labels.length);
  const x = (i) => pad.l + (i / (n - 1)) * iw;
  const y = (v) => pad.t + ih - ((v - lo) / (hi - lo || 1)) * ih;
  let s = `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${series.map((q) => q.name).join(', ')}">`;
  for (const t of tk) s += `<line class="gridl" x1="${pad.l}" x2="${w - pad.r}" y1="${y(t)}" y2="${y(t)}"/><text x="${pad.l - 6}" y="${y(t) + 4}" text-anchor="end">${short(t)}</text>`;
  if (lo < 0) s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(0)}" y2="${y(0)}" stroke="#b23b2a" stroke-dasharray="4 3"/>`;
  labels.forEach((l, i) => {
    const last = i === labels.length - 1;
    // Skip a regular label that would crowd the last one; the last is right-aligned so it stays inside the chart.
    if ((i % every === 0 && labels.length - 1 - i >= every / 2) || last) s += `<text x="${x(i)}" y="${h - 8}" text-anchor="${last ? 'end' : 'middle'}">${l}</text>`;
  });
  let lx = pad.l;
  for (const q of series) {
    const pts = q.values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    s += `<polyline points="${pts}" fill="none" stroke="${q.color}" stroke-width="2.4" stroke-linejoin="round" ${q.dash ? 'stroke-dasharray="6 4"' : ''}/>`;
    s += `<rect x="${lx}" y="5" width="12" height="4" rx="2" fill="${q.color}"/><text x="${lx + 16}" y="12">${q.name}</text>`;
    lx += 26 + q.name.length * 6.2;
  }
  return s + '</svg>';
}

// Donut with a legend beside it: [{label, value, color}]; the total sits in the hole.
export function donut(rows, { size = 150, title = '' } = {}) {
  const total = rows.reduce((s, r) => s + r.value, 0) || 1;
  const r = size / 2 - 14;
  const c = 2 * Math.PI * r;
  let at = 0;
  let s = `<svg class="chart donut" viewBox="0 0 ${size} ${size}" role="img" aria-label="${title}">`;
  for (const row of rows) {
    const len = (row.value / total) * c;
    s += `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${row.color}" stroke-width="24" stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}" stroke-dashoffset="${(-at).toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"><title>${row.label}: ${fmt(row.value)}</title></circle>`;
    at += len;
  }
  s += `<text x="${size / 2}" y="${size / 2 - 2}" text-anchor="middle" style="font:700 17px var(--serif);fill:#1d2330">${short(total)}</text>`;
  s += `<text x="${size / 2}" y="${size / 2 + 15}" text-anchor="middle">spent</text></svg>`;
  return s;
}

// Horizontal bars: [{label, value, limit?}] sorted as given.
export function hbars(rows, { w = 560, row = 26 } = {}) {
  const h = rows.length * row + 4;
  const max = Math.max(1, ...rows.map((r) => Math.max(r.value, r.limit || 0)));
  const lw = 176;
  const iw = w - lw - 64;
  let s = `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Spending by category">`;
  rows.forEach((r, i) => {
    const y0 = i * row + 4;
    const bw = (r.value / max) * iw;
    const over = r.limit && r.value > r.limit;
    s += `<text x="${lw - 8}" y="${y0 + 14}" text-anchor="end" style="fill:#1d2330">${r.label}</text>`;
    s += `<rect x="${lw}" y="${y0 + 3}" width="${Math.max(2, bw)}" height="15" rx="3" fill="${over ? '#b23b2a' : '#b86a35'}"/>`;
    if (r.limit) s += `<line x1="${lw + (r.limit / max) * iw}" x2="${lw + (r.limit / max) * iw}" y1="${y0}" y2="${y0 + 21}" stroke="#1b2433" stroke-width="2"/>`;
    // The amount sits past whichever ends later, the bar or the limit tick, so the two never overlap.
    const end = Math.max(bw, r.limit ? (r.limit / max) * iw : 0);
    s += `<text x="${lw + end + 6}" y="${y0 + 14}">${short(r.value)}</text>`;
  });
  return s + '</svg>';
}

// SVG charts drawn from numbers (no library): paired monthly bars, mini bars for the overview, a multi-line
// chart with optional area and end labels, horizontal bars against limits.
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
    if (q.area) s += `<polygon points="${x(0)},${y(Math.max(lo, 0))} ${pts} ${x(q.values.length - 1)},${y(Math.max(lo, 0))}" fill="${q.color}" opacity="0.12"/>`;
    s += `<polyline points="${pts}" fill="none" stroke="${q.color}" stroke-width="${q.width || 2.4}" stroke-linejoin="round" ${q.dash ? 'stroke-dasharray="6 4"' : ''}/>`;
    // dot marks the first point where the line reaches zero (a debt-free date); the date itself is in the legend.
    if (q.dot) {
      const i = q.values.findIndex((v, k) => k > 0 && v <= 0);
      if (i > 0) s += `<circle cx="${x(i)}" cy="${y(0)}" r="5.5" fill="${q.color}" stroke="#fff" stroke-width="2"/>`;
    }
    s += `<rect x="${lx}" y="5" width="12" height="4" rx="2" fill="${q.color}"/><text x="${lx + 16}" y="12">${q.name}</text>`;
    lx += 34 + q.name.length * 6.6;
  }
  return s + '</svg>';
}

// Small paired bars for a dark or coloured panel: [{label, a, b}], a = in, b = out; light strokes, white text.
export function miniBars(rows, { w = 440, h = 96, a = '#ffffff', b = '#f3b98c' } = {}) {
  const max = Math.max(1, ...rows.flatMap((r) => [r.a, r.b]));
  const slot = w / rows.length;
  const bw = Math.min(16, slot * 0.22);
  const ih = h - 22;
  let s = `<svg class="chart mini" viewBox="0 0 ${w} ${h}" role="img" aria-label="Income and spending, last ${rows.length} months">`;
  rows.forEach((r, i) => {
    const x = slot * i + slot / 2;
    const ha = (r.a / max) * ih;
    const hb = (r.b / max) * ih;
    s += `<rect x="${x - bw - 1}" y="${ih - ha}" width="${bw}" height="${ha}" rx="2" fill="${a}" opacity="0.92"/>`;
    s += `<rect x="${x + 1}" y="${ih - hb}" width="${bw}" height="${hb}" rx="2" fill="${b}"/>`;
    s += `<text x="${x}" y="${h - 3}" text-anchor="middle" style="fill:#ffe9d8;font-size:14px">${r.label}</text>`;
  });
  return s + '</svg>';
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

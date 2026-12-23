// Alarms: everything that ends at a known time. The Windows host watches the clock (it also works minimised),
// a plain browser page does it itself. Sound is always played by the page.
import { S, host, onChange, toast, usd, plural, many, span } from './core.js';
import { tr } from './lang.js';
import { BENCH } from './rules.js';
import { cellAt, washAt, wipeAt } from './calc.js';

export const benchNo = b => S.bench.list.filter(x => x.type === b.type).indexOf(b) + 1;
/** Every running bench: [{id, at, bench, title, text, i, q, n}], the nearest first. */
export function running(now = Date.now()) {
  const out = [];
  for (const b of S.bench.list) {
    const t = BENCH[b.type], title = `${t.n} ${benchNo(b)}`;
    if (t.cash) {
      if (b.at) { const s = washAt(b, now); out.push({ id: `${b.id}:${Math.round(s.end / 1000)}`, at: s.end, bench: b.id, title, text: tr(`${usd(b.all || b.sum)} laundered`, `Отмыто ${usd(b.all || b.sum)}`), i: 'cash_3', q: 1, n: 0 }); }
      continue;
    }
    const by = new Map();
    for (const c of b.cells) {
      if (!c?.at) continue;
      const end = cellAt(b, c, S.bench.time, now).end, sec = Math.round(end / 1000), k = t.kinds.find(x => x.id === c.k);
      const g = by.get(sec);
      if (g) g.n++; else by.set(sec, { id: `${b.id}:${sec}`, at: end, bench: b.id, title, i: k.ripe || k.i, q: k.q, n: 1, name: k.n });
    }
    for (const g of by.values()) out.push({ ...g, text: b.type === 'grow' ? tr(`Grown: ${many(g.n, 'bush', 'bushes')}`, `Созрело: ${g.n} ${plural(g.n, 'куст', 'куста', 'кустов')}`) : `${t.done}: ${g.name}${g.n > 1 ? ` ×${g.n}` : ''}` });
  }
  return out.sort((a, b) => a.at - b.at);
}
function reminders() {
  if (!S.wipe.start) return [];
  const end = wipeAt(S.wipe.start);
  return Object.keys(S.wipe.remind).filter(m => S.wipe.remind[m]).map(m => ({ id: `wipe:${m}:${end}`, at: end - m * 60000, title: tr('Confiscation', 'Конфискация'), text: tr(`Confiscation in ${span(m * 60)}`, `До конфискации осталось ${span(m * 60)}`), i: 'evict_plot_1', q: 4 }));
}
export const alarms = () => [...running(), ...reminders()];

// ---- sound: a short bell, made on the spot so there is no file to ship
let ctx = null;
export function ring(vol = S.sound.vol) {
  if (!vol) return;
  ctx ||= new AudioContext();
  ctx.resume();
  const out = ctx.createGain(), t0 = ctx.currentTime + .03;
  out.gain.value = vol * .8; out.connect(ctx.destination);
  for (let r = 0; r < 3; r++) for (const [dt, f] of [[0, 784], [.15, 1175], [.3, 1568]]) for (const [mul, g] of [[1, .42], [2.01, .16], [3.02, .06]]) {
    const o = ctx.createOscillator(), a = ctx.createGain(), t = t0 + r * .95 + dt;
    o.frequency.value = f * mul; o.connect(a); a.connect(out);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .006); a.gain.exponentialRampToValueAtTime(.0001, t + .75);
    o.start(t); o.stop(t + .8);
  }
}

const fired = new Set(), born = Date.now();
function fire(a) {
  if (fired.has(a.id)) return;
  fired.add(a.id);
  if (S.sound.on) ring();
  toast(a.title, a.text, a.i, a.q, 12000);
}

let sent = '';
function sync() {
  if (!host) return;
  const list = alarms().filter(a => a.at > Date.now()).map(({ id, at, title, text }) => ({ id, at: Math.round(at), title, text }));
  const json = JSON.stringify({ t: 'alarms', note: S.sound.note, list });
  if (json !== sent) { sent = json; host.postMessage(JSON.parse(json)); }
}

export function startAlarms() {
  // what ended while the program was closed: one quiet line, no sound
  const late = running(born).filter(a => a.at <= born);
  for (const a of alarms()) if (a.at <= born) fired.add(a.id);
  if (late.length) toast(tr('Already done', 'Уже готово'), late.slice(0, 3).map(a => `${a.title}: ${a.text}`).join('. ') + (late.length > 3 ? tr(` and ${late.length - 3} more`, ` и ещё ${late.length - 3}`) : ''), late[0].i, late[0].q, 10000);
  onChange(sync); sync();
  if (host) host.addEventListener('message', e => { if (e.data?.t === 'alarm') { const a = alarms().find(x => x.id === e.data.id); if (a) fire(a); } });
  else setInterval(() => { const now = Date.now(); for (const a of alarms()) if (a.at <= now && !fired.has(a.id)) fire(a); }, 500);
}

// Pure calculations, no page code. Tested by tests/calc.test.mjs.
import { tr } from './lang.js';
import { YEAR, CAP, LENNY, LINE, WASH, BENCH, DECODERS, FUSES, TARGETS, RAID, FAME, BAGS, WIPE } from './rules.js';

// ---- sentence
export const LINES = [
  ['bank', tr('Bank account', 'Банковский счет')], ['goods', tr('Possessions', 'Имущество')], ['estate', tr('Properties', 'Недвижимость')], ['cars', tr('Vehicles', 'Транспорт')], ['land', tr('Land ownership', 'Землевладение')],
  ['links', tr('Establishing criminal ties', 'Установление преступных связей')], ['clan', tr('Funding criminal clans', 'Финансирование преступных кланов')], ['lenny', tr('Large-value transfer to a third party', 'Особо крупный перевод третьим лицам')],
];
export const lineOf = id => LINE.find(([, re]) => re.test(id))?.[0] || 'goods';

/** Everything the court counts, by the lines of the verdict. nodes = {id: node}. */
export function sentence(S, nodes) {
  const L = Object.fromEntries(LINES.map(([id, n]) => [id, { id, n, sum: 0, items: [] }]));
  const add = (line, it) => { if (it.sum > 0) { L[line].sum += it.sum; L[line].items.push(it); } };
  add('bank', { id: 'bank', n: tr('Money in the account', 'Деньги на счете'), sum: S.money.bank });
  add('goods', { id: 'cash', n: tr('Cash', 'Наличные'), sum: S.money.cash, i: 'cash_3', q: 0 });
  add('goods', { id: 'other', n: tr('Other possessions', 'Другое имущество'), sum: S.money.other });
  add('clan', { id: 'clan', n: tr('Clan contributions', 'Взносы в клан'), sum: S.money.clan });
  for (const id in S.tree.open) if (nodes[id]) add('links', { id, n: nodes[id].n, sum: nodes[id].r, i: nodes[id].i, q: nodes[id].q });
  for (const id in S.tree.have) if (nodes[id]) add(lineOf(id), { id, n: nodes[id].n, k: S.tree.have[id], sum: nodes[id].s * S.tree.have[id], i: nodes[id].i, q: nodes[id].q, src: 'tree' });
  const lines = Object.values(L);
  for (const l of lines) l.items.sort((a, b) => b.sum - a.sum);
  const total = lines.reduce((a, l) => a + l.sum, 0);
  const base = Math.floor(total / YEAR), extra = S.money.lenny === 1 ? LENNY.years : 0;
  let years = Math.max(0, base - S.money.off), limit = null;
  const cap = (n, k) => { if (years > n) { years = Math.max(0, n); limit = k; } };
  cap(CAP.server - S.money.srv, 'server'); cap(CAP.day - S.money.today, 'day');
  years += extra; cap(CAP.all - S.money.total, 'all');      // Lenny's ten years come on top of both limits
  return { lines, total, base, extra, years, limit, part: (total % YEAR) / YEAR, next: YEAR - total % YEAR };
}

// ---- workbenches
/** Mods that really stand in the cells → sum of their speed bonuses and extra cargo cells. */
export function modsOf(bench) {
  const t = BENCH[bench.type], by = Object.fromEntries(t.mods.map(m => [m.id, m]));
  return bench.mods.map(id => by[id]).filter(Boolean);
}
export const speed = bench => 1 + modsOf(bench).reduce((a, m) => a + m.add, 0);
export function cellCount(bench) {
  const t = BENCH[bench.type];
  return t.cash ? 0 : t.cells[Math.min(bench.grade || 0, t.cells.length - 1)] + modsOf(bench).reduce((a, m) => a + (m.cells || 0), 0);
}
/** Seconds without mods; the player's own number wins. */
export function baseOf(bench, kind, own = {}) {
  const k = BENCH[bench.type].kinds.find(x => x.id === kind);
  if (!k) return 0;
  const g = bench.grade || 0;
  return own[`${bench.type}:${kind}${k.grade ? ':' + g : ''}`] || (k.grade ? k.grade[g] : k.base);
}
/** One cargo cell at the moment now: p = done 0..1, left = seconds, end = ms. */
export function cellAt(bench, cell, own, now) {
  const need = baseOf(bench, cell.k, own) / speed(bench);
  if (!cell.at) return { p: 0, left: need, need, end: 0, run: false, ready: false };
  const p = Math.min(1, cell.d + (now - cell.at) / 1000 / need);
  const end = cell.at + (1 - cell.d) * need * 1000;
  return { p, left: Math.max(0, (end - now) / 1000), need, end, run: p < 1, ready: p >= 1 };
}
/** Fixes the progress so far; call before the speed of a running bench changes. */
export function settle(bench, own, now) {
  if (BENCH[bench.type].cash) { washSettle(bench, now); return; }
  for (const c of bench.cells) if (c?.at) { const s = cellAt(bench, c, own, now); if (s.run) { c.d = s.p; c.at = now; } else { c.d = 1; c.at = s.end; } }
}

// ---- laundering desk: 450 every 30 s, faster while a lot of cash lies in it
const stored = left => WASH.stored.find(([m]) => left >= m)?.[1] || 0;
/** Whole dollars per tick: with the cents dropped the times match wikily.gg to the second. */
const perTick = (bonus, left) => Math.floor(WASH.rate * (1 + bonus + stored(left)) + 1e-6);
export const washBonus = bench => modsOf(bench).reduce((a, m) => a + m.add, 0) + (bench.clan || 0) / 100;
/** Seconds to launder everything. */
export function washTime(amount, bonus) {
  let left = amount, ticks = 0;
  const steps = [...WASH.stored.map(s => s[0]), 0];
  for (const floor of steps) {
    if (left <= 0) break;
    if (left < floor) continue;
    const per = perTick(bonus, left);
    // whole ticks until the amount falls under this step
    const n = floor ? Math.floor((left - floor) / per) + 1 : Math.ceil(left / per - 1e-9);
    ticks += n; left -= n * per;
  }
  return ticks * WASH.tick;
}
/** Cash left after sec seconds. */
export function washLeft(amount, bonus, sec) {
  let left = amount, ticks = Math.floor(sec / WASH.tick + 1e-9);
  for (const floor of [...WASH.stored.map(s => s[0]), 0]) {
    if (left <= 0 || ticks <= 0) break;
    if (left < floor) continue;
    const per = perTick(bonus, left);
    const n = Math.min(ticks, floor ? Math.floor((left - floor) / per) + 1 : Math.ceil(left / per - 1e-9));
    ticks -= n; left -= n * per;
  }
  return Math.max(0, left);
}
export function washAt(bench, now) {
  const b = washBonus(bench), need = washTime(bench.sum, b);
  if (!bench.at) return { left: need, need, money: bench.sum, p: 0, end: 0, run: false, ready: false };
  const sec = (now - bench.at) / 1000, end = bench.at + need * 1000, money = washLeft(bench.sum, b, sec);
  const all = bench.all || bench.sum;
  return { left: Math.max(0, need - sec), need, money, p: all ? 1 - money / all : 1, end, run: end > now, ready: end <= now };
}
function washSettle(bench, now) {
  if (!bench.at) return;
  const s = washAt(bench, now);
  if (!s.run) { bench.all = bench.all || bench.sum; bench.sum = 0; bench.at = s.end; return; }
  // keep the unfinished tick: move the start back by the seconds that already passed in it
  bench.all = bench.all || bench.sum; bench.sum = s.money; bench.at = now - ((now - bench.at) % (WASH.tick * 1000));
}

/** Money of the plantation: bags and dollars per hour for the bushes on the tables. */
export function growIncome(benches, own, opt) {
  const bags = opt.bags ? BAGS.water : BAGS.plain, up = 1 + FAME[opt.fame || 0];
  let perHour = 0, bagHour = 0, crop = 0, planted = 0, cells = 0;
  for (const b of benches.filter(x => x.type === 'grow')) {
    cells += cellCount(b);
    for (const c of b.cells.slice(0, cellCount(b))) {
      if (!c) continue;
      const k = BENCH.grow.kinds.find(x => x.id === c.k), t = baseOf(b, c.k, own) / speed(b) + BENCH.grow.after;
      planted++; crop += bags * k.bag * up; bagHour += bags * 3600 / t; perHour += bags * k.bag * up * 3600 / t;
    }
  }
  return { perHour, bagHour, crop, planted, cells };
}

// ---- raid
export const defence = (target, fuses, bunker = false) => target.base + (bunker ? RAID.bunker : 0) + fuses.reduce((a, n, i) => a + n * FUSES[i].v, 0);
/** Fewest decoders out of have that open the panel (then least waste, then cheapest); null when they are not enough. */
export function pick(def, have = [Infinity, Infinity, Infinity]) {
  if (def <= 0) return [0, 0, 0];
  const [u, e, l] = DECODERS.map(d => d.v);
  let best = null, score = null;
  for (let c = 0; c <= Math.min(have[2], Math.ceil(def / l)); c++) {
    const a = Math.max(0, def - c * l);
    for (let b = 0; b <= Math.min(have[1], Math.ceil(a / e)); b++) {
      const x = Math.ceil(Math.max(0, a - b * e) / u);
      if (x > have[0]) continue;
      const s = [x + b + c, x * u + b * e + c * l - def, x * DECODERS[0].p + b * DECODERS[1].p + c * DECODERS[2].p];
      if (!score || s[0] < score[0] || (s[0] === score[0] && (s[1] < score[1] || (s[1] === score[1] && s[2] < score[2])))) { best = [x, b, c]; score = s; }
    }
  }
  return best;
}
/** The whole plan: every panel is hacked on its own, so decoders are not shared between panels. */
export function raid(plan, own) {
  const rows = plan.map(p => { const t = TARGETS.find(x => x.id === p.t); return { p, t, def: defence(t, p.f, p.b) }; });
  const single = DECODERS.map(d => { const n = rows.reduce((a, r) => a + Math.ceil(r.def / d.v), 0); return { n, sec: n * RAID.sec, cost: n * d.p }; });
  let left = [...own], used = [0, 0, 0], short = 0, ok = rows.length > 0;
  for (const r of rows) {
    r.use = ok ? pick(r.def, left) : null;
    if (r.use) { left = left.map((n, i) => n - r.use[i]); used = used.map((n, i) => n + r.use[i]); } else { short += ok ? r.def - left.reduce((a, n, i) => a + n * DECODERS[i].v, 0) : r.def; ok = false; left = [0, 0, 0]; }
  }
  const n = used.reduce((a, x) => a + x, 0);
  return { rows, single, total: rows.reduce((a, r) => a + r.def, 0), ok, used, left, short, sec: n * RAID.sec };
}

// ---- confiscation
export const wipeAt = start => start + WIPE.days * 86400000;
/** Last planned opening before now, for the server region. */
export function lastOpening(region, now) {
  const d = new Date(now); d.setUTCHours(WIPE[region], 0, 0, 0);
  return d.getTime() > now ? d.getTime() - 86400000 : d.getTime();
}

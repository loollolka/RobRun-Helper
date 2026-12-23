// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import G from '../source/RobRunHelper/web/data/game.js';
import * as C from '../source/RobRunHelper/web/js/calc.js';
import * as R from '../source/RobRunHelper/web/js/rules.js';
import { migrate } from '../source/RobRunHelper/web/js/migrate.js';

const NODE = Object.fromEntries(G.nodes.map(n => [n.id, n]));
const blank = () => ({ tree: { open: {}, have: {} }, money: { bank: 0, cash: 0, clan: 0, other: 0, lenny: 0, today: 0, srv: 0, total: 0, off: 0 } });
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} vs ${b}`);

test('sentence: $1M in the bank and $2M of property at base price is 3 years', () => {
  const s = blank(); s.money.bank = 1e6;
  s.tree.have = { settlement_sale_2: 1 };            // base price 2M, counts 40%
  const r = C.sentence(s, NODE);
  assert.equal(r.total, 1.8e6); assert.equal(r.years, 3);
});
test('sentence: every line gets its own things', () => {
  const s = blank();
  s.tree.open = { fan_1: 1, home_2: 1 }; s.tree.have = { royal_e: 1, home_2: 1, plot_sale_1: 1, fan_1: 2, car_ecu_1: 1, rc556_m2: 1 };
  s.money.cash = 5000; s.money.clan = 7000; s.money.other = 600000;
  const L = Object.fromEntries(C.sentence(s, NODE).lines.map(l => [l.id, l.sum]));
  assert.deepEqual(L, { bank: 0, goods: 5000 + 20000 + 12800 + 600000, estate: 240000, cars: 400000 + 5600, land: 40000, links: 300000, clan: 7000, lenny: 0 });
});
test('sentence: caps, and Lenny on top of them', () => {
  const s = blank(), got = () => { const r = C.sentence(s, NODE); return [r.years, r.limit]; };
  s.money.bank = 3e7; assert.deepEqual(got(), [40, 'server']);
  s.money.lenny = 1; assert.deepEqual(got(), [50, 'server']);
  s.money.lenny = 2; assert.deepEqual(got(), [40, 'server']);
  s.money.srv = 25; assert.deepEqual(got(), [15, 'server']);
  s.money.today = 35; assert.deepEqual(got(), [5, 'day']);
  s.money.lenny = 1; s.money.total = 1195; assert.deepEqual(got(), [5, 'all']);
  Object.assign(s.money, { bank: 1e6, srv: 0, today: 0, total: 0, off: 1 }); assert.deepEqual(got(), [11, null]);
});
test('old saves: cargo goes, broken cells are repaired, Lenny becomes a number, collection marks move to the right items', () => {
  const s = migrate({ v: 1, money: { lenny: true, total: 79 }, cargo: { safe4: 1 }, extra: {}, map: { floor: 'all', off: {} }, coll: { have: { car_device_4: 1, car_device_2: 2, alcohol_1: 3 } },
    bench: { list: [{ id: 'b1', type: 'open', cells: [{ k: 'suitcase' }, { k: 'statue' }, { k: 'suitcase', d: .5, at: 7 }], mods: ['tools', 'nope'], vip: true }, { id: 'b2', type: 'gone', cells: [], mods: [] }] } });
  assert.deepEqual([s.v, s.money.lenny, s.money.total, s.cargo, s.extra, s.map.floor], [2, 1, 79, undefined, undefined, undefined]);
  assert.deepEqual(s.coll.have, { car_device_2: 1, car_device_3: 2, alcohol_1: 3 });
  assert.deepEqual(s.bench.list, [{ id: 'b1', type: 'open', cells: [{ k: 'suitcase', d: 0, at: 0 }, null, { k: 'suitcase', d: .5, at: 7 }], mods: ['tools', null] }]);
  assert.equal(migrate(null), null); assert.deepEqual(migrate({ v: 2, coll: { have: { car_device_2: 1 } } }).coll.have, { car_device_2: 1 });
});
test('the mansion is gone: old raid plans and laundering desks keep working', () => {
  const s = migrate({ v: 2, raid: { plan: [{ t: 'home_3', f: [0, 0, 0, 0] }, { t: 'home_2', f: [1, 0, 0, 0] }], own: [0, 0, 0] },
    bench: { list: [{ id: 'b1', type: 'wash', grade: 2, cells: [], mods: ['cnt1', 'cnt1', 'cnt1', 'cnt1', 'cnt1', 'cnt1'], sum: 1e6, at: 5 }] } });
  assert.deepEqual(s.raid.plan.map(p => p.t), ['home_2']);
  const b = s.bench.list[0], homes = Object.values(R.WASH.homes); assert.equal(b.grade, homes.length - 1); assert.equal(b.sum, 1e6);
  assert.ok(b.mods.length <= homes[b.grade].slots, `${b.mods.length} mods`);
});
test('grow table: all three mods make 40:00, with collecting 40:05', () => {
  const b = { type: 'grow', cells: [{ k: 'b1', d: 0, at: 0 }], mods: ['fan', 'pump', 'lamp'] };
  near(C.speed(b), 1.5); near(C.cellAt(b, b.cells[0], {}, 0).need, 2400);
  near(C.growIncome([b], {}, {}).crop, 12000); near(C.growIncome([b], {}, {}).perHour, 12000 * 3600 / 2405, 1e-3);
  near(C.growIncome([b], {}, { bags: true, fame: 4 }).crop, 3.75 * 4000 * 1.5);
});
test('a mod placed half way keeps the progress and changes only the rest', () => {
  const b = { type: 'grow', cells: [{ k: 'b1', d: 0, at: 1000 }], mods: [null, null, null] };
  const half = 1000 + 1800e3;
  C.settle(b, {}, half); b.mods[2] = 'lamp';
  const s = C.cellAt(b, b.cells[0], {}, half);
  near(s.p, .5); near(s.left, 1800 / 1.24, 1e-3);
  assert.ok(C.cellAt(b, b.cells[0], {}, half + 1800e3).ready);
});
test('cells: vise and tool boxes add places, grades change them', () => {
  assert.equal(C.cellCount({ type: 'open', cells: [], mods: ['tools', null, 'vise'] }), 3);
  assert.equal(C.cellCount({ type: 'swap', cells: [], mods: [null, null, 'box4'] }), 3);
  assert.deepEqual([0, 1, 2].map(g => C.cellCount({ type: 'freeze', grade: g, cells: [], mods: [] })), [4, 6, 8]);
  assert.equal(C.baseOf({ type: 'cook', grade: 2 }, 'rea1'), 2696);
  assert.equal(C.baseOf({ type: 'freeze', grade: 0 }, 'conc1', { 'freeze:conc1': 2700 }), 2700);
});
test('laundering $1M matches wikily.gg', () => {
  const hms = s => [s / 3600 | 0, s % 3600 / 60 | 0, s % 60].join(':');
  assert.equal(hms(C.washTime(1e6, 0)), '16:4:30');
  assert.equal(hms(C.washTime(1e6, .15)), '14:12:30');
  assert.equal(hms(C.washTime(1e6, .2)), '13:41:0');
  assert.equal(hms(C.washTime(1e6, .3)), '12:44:0');
});
test('laundering: the amount runs down to zero exactly at the end', () => {
  for (const [sum, b] of [[1e6, 0], [3.3e6, .45], [777, 0], [5e7, .5]]) {
    const t = C.washTime(sum, b);
    assert.equal(C.washLeft(sum, b, t), 0); assert.ok(C.washLeft(sum, b, t - 30) > 0); assert.equal(C.washLeft(sum, b, 0), sum);
  }
  const b = { type: 'wash', sum: 1e6, at: 1000, mods: ['cnt1'] };
  const before = C.washAt(b, 1000 + 3600e3 + 12e3);
  C.settle(b, {}, 1000 + 3600e3 + 12e3);
  near(C.washAt(b, 1000 + 3600e3 + 12e3).left, before.left, 31);
});
test('raid: a trailer without fuses takes 5, 2 or 1 decoders', () => {
  const r = C.raid([{ t: 'home_1', f: [0, 0, 0, 0] }], [0, 0, 0]);
  assert.deepEqual(r.single.map(x => [x.n, x.sec]), [[5, 60], [2, 24], [1, 12]]);
  assert.equal(r.ok, false); assert.equal(r.short, 5);
});
test('raid: own decoders are spent panel by panel', () => {
  const plan = [{ t: 'wall_2', f: [3, 0, 0, 0] }, { t: 'home_1', f: [0, 0, 0, 0] }];
  assert.deepEqual(C.pick(5, [9, 9, 9]), [0, 0, 1]); assert.deepEqual(C.pick(4, [1, 9, 0]), [1, 1, 0]);
  const r = C.raid(plan, [0, 2, 1]);
  assert.equal(r.total, 10); assert.equal(r.ok, true); assert.deepEqual(r.rows.map(x => x.use), [[0, 0, 1], [0, 2, 0]]);
  assert.equal(C.raid(plan, [1, 0, 1]).short, 4);
});
test('wipe: planned opening is the last one before now', () => {
  const now = Date.UTC(2026, 11, 23, 16, 0);
  assert.equal(C.lastOpening('eu', now), Date.UTC(2026, 11, 22, 17)); assert.equal(C.lastOpening('us', now), Date.UTC(2026, 11, 23, 1));
  assert.equal(C.wipeAt(0), 7 * 86400000);
});
test('data: the tree has no broken links and every picture exists', async () => {
  const { existsSync } = await import('node:fs');
  const web = new URL('../source/RobRunHelper/web/', import.meta.url);
  const has = i => existsSync(new URL(`img/it/${i.replace(/\s+/g, '').toLowerCase()}.webp`, web));
  assert.equal(G.nodes.length, 173); assert.equal(G.sets.length, 34);
  for (const n of G.nodes) { assert.ok(!n.p || NODE[n.p], n.id); assert.ok(n.n && has(n.i), n.id + ' ' + n.i); assert.ok(n.s >= 0 && n.r >= 0); }
  for (const [id, i] of Object.entries(G.items)) assert.ok(has(i.i), id);
  const pics = [...Object.values(R.KEYS).map(([i]) => ({ i })), ...Object.values(R.EXHIBITS), ...Object.values(R.THINGS), ...R.TRADES.map(t => t.get), ...R.TARGETS, ...R.FUSES, ...R.DECODERS, ...R.COLL.map(c => ({ i: c.box })),
    ...Object.values(R.BENCH).flatMap(b => [...(b.kinds || []), ...b.mods, ...(b.kinds || []).filter(k => k.ripe).map(k => ({ i: k.ripe })), ...(b.grades || []).map(i => ({ i }))])];
  for (const p of pics) assert.ok(has(p.i), p.i);
  for (const [, , t] of R.TATTOOS) assert.ok(!t || existsSync(new URL(`img/tat/tattoo_${t}.webp`, web)), t);
  for (const [, no] of R.TATTOOS) assert.ok(G.tattooTexts[no], String(no));
});

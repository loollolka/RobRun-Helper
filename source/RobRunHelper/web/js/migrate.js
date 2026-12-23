// Old saves → the shape of this version. Runs before anything reads the state; tested by tests/calc.test.mjs.
import { BENCH } from './rules.js';

/** Six collection items were counted under a neighbour's id before v2. */
const MOVED = { alcohol_2: 'alcohol_4', car_device_4: 'car_device_2', car_device_2: 'car_device_3', car_device_3: 'car_device_5', weapon_trinket_4: 'weapon_trinket_1', weapon_trinket_5: 'weapon_trinket_4' };

export function migrate(s) {
  if (!s || typeof s !== 'object') return null;
  if ((s.v || 1) < 2) {
    delete s.cargo; delete s.extra; delete s.map?.floor;
    if (s.money) s.money.lenny = s.money.lenny ? 1 : 0;
    for (const b of s.bench?.list || []) delete b.vip;
    if (s.coll?.have) s.coll.have = Object.fromEntries(Object.entries(s.coll.have).map(([id, n]) => [MOVED[id] || id, n]));
    s.v = 2;
  }
  // a bench, a cargo or a mod this version does not know would break the page, so it is dropped
  if (Array.isArray(s.bench?.list)) {
    const has = (list, id) => list.some(x => x.id === id);
    s.bench.list = s.bench.list.filter(b => BENCH[b?.type] && Array.isArray(b.cells) && Array.isArray(b.mods));
    for (const b of s.bench.list) {
      const t = BENCH[b.type];
      b.cells = b.cells.map(c => c && has(t.kinds || [], c.k) ? { k: c.k, d: +c.d || 0, at: +c.at || 0 } : null); b.mods = b.mods.map(m => m && has(t.mods, m) ? m : null);
    }
  }
  return s;
}

// "Карта": the user's own map of the city with the floors of every building, what stands behind the locked doors
// and what to bring for them. Plans, safes, computers and cargo places come from the game's own scene.
import { S, NODE, $, save, pic, ico, esc, usd, plural, clamp, cell, delegate, many, num } from './core.js';
import { tr, LANG } from './lang.js';
import { KEYS, ROOMS, EXHIBITS, HOUSE_NOTE, DRILL, CHARGE } from './rules.js';

const NS = 'http://www.w3.org/2000/svg', MAXS = 40;
const NEAR = 3;                       // px per metre: from here on floors, safes and computers are shown
const floorName = f => f === -1 ? tr('basement', 'подвал') : tr(`floor ${f}`, `${f} этаж`);
const sq = (c, inner, s) => `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><rect x="2" y="2" width="28" height="28" rx="3" fill="${c}" stroke="#fff" stroke-width="2.5"/>${inner}</svg>`;
const DIAL = '<rect x="8" y="8" width="16" height="16" rx="2" fill="none" stroke="#fff" stroke-width="2.4"/><circle cx="16" cy="16" r="3.6" fill="none" stroke="#fff" stroke-width="2.2"/><path d="M16 12.4v-1.6M19.6 16h1.6M16 19.6v1.6M12.4 16h-1.6" stroke="#fff" stroke-width="2"/>';
const SV = {
  room: s => sq('var(--c-room)', '<path d="M11 15v-3a5 5 0 0 1 10 0v3" fill="none" stroke="#fff" stroke-width="2.6"/><rect x="9" y="14.5" width="14" height="10" rx="1.5" fill="#fff"/><circle cx="16" cy="19.5" r="1.8" fill="var(--c-room)"/>', s),
  vip: s => sq('var(--c-vip)', '<rect x="7" y="10" width="18" height="12" rx="2" fill="#fff"/><rect x="7" y="13" width="18" height="2.6" fill="var(--c-vip)"/><rect x="10" y="18" width="6" height="2" fill="var(--c-vip)"/>', s),
  vault: s => sq('var(--c-vault)', '<circle cx="16" cy="16" r="8.4" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M16 9v14M9 16h14" stroke="#fff" stroke-width="2.2"/><circle cx="16" cy="16" r="2.6" fill="#fff"/>', s),
  ex: s => sq('var(--c-ex)', '<path d="M11 8.5h10l4 5.5-9 10.5L7 14z" fill="#fff"/><path d="M7.5 14h17M13 14l3 9 3-9" fill="none" stroke="var(--c-ex)" stroke-width="1.6"/>', s),
  safe: s => sq('var(--c-safe)', DIAL, s),
  big: s => sq('var(--c-big)', DIAL, s),
  pc: s => sq('var(--c-pc)', '<rect x="7" y="8.5" width="18" height="11.5" rx="1.5" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M12 24.5h8M16 20.5v4" stroke="#fff" stroke-width="2.4"/>', s),
  star: s => `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><path d="M16 2.5l4 8.6 9.4 1.1-7 6.4 1.9 9.3L16 23.2l-8.3 4.7 1.9-9.3-7-6.4 9.4-1.1z" fill="var(--c-event)" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg>`,
  dot: s => `<svg width="${s}" height="${s}" viewBox="0 0 18 18"><circle cx="9" cy="9" r="6.5" fill="var(--c-cargo)" stroke="#fff" stroke-width="2"/></svg>`,
  rooms: s => `<svg width="${s}" height="${s}" viewBox="0 0 22 22"><rect x="2" y="2" width="18" height="18" fill="#d5d5d5" stroke="#5e5e5e" stroke-width="2.4"/><path d="M11 2v7M11 13v7M11 11h9" fill="none" stroke="#5e5e5e" stroke-width="2.4"/></svg>`,
};
const ORDER = ['bicons', 'cargo', 'bush', 'event', 'bank', 'gun', 'big', 'pc', 'safe', 'ex', 'room', 'vip', 'van'];
const USB = '<svg class="us" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 1.5h6V7H7zM5 7h10v7.5a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill="currentColor"/><path d="M8.8 3.4v1.8M11.2 3.4v1.8" stroke="#171514" stroke-width="1.2"/></svg>';
let keep = null;                      // the view, kept while the program runs

// ---- how much cargo was found: the player's own runs
const runs = key => S.rooms[key] || [];
const avg = key => { const r = runs(key); return r.length ? r.reduce((a, n) => a + n, 0) / r.length : null; };
const dec = x => num(Math.round(x * 10) / 10);
const typed = {};
const runsHtml = (key, max) => {
  const r = runs(key), a = avg(key), n = typed[key] ?? 0;
  return `<div class="sec">${tr('How much cargo is there', 'Сколько там груза')}</div><div class="rc-r" data-key="${key}" data-max="${max}"><p>${a === null ? tr(`${many(max, 'cargo spot', 'cargo spots')}, but the server decides how many are filled. Record what you find and the average will show here.`, `Мест для груза ${max}, но заполнит их сервер. Записывай, сколько нашёл, и здесь появится среднее.`) : tr(`On average <b class="lime big">${dec(a)}</b> of ${max} over ${many(r.length, 'run', 'runs')}`, `В среднем <b class="lime big">${dec(a)}</b> из ${max} за ${r.length} ${plural(r.length, 'заход', 'захода', 'заходов')}`)}</p>
    <div class="row"><span class="step"><button data-act="found" data-d="-1" aria-label="${tr('Less', 'Меньше')}">−</button><output>${n}</output><button data-act="found" data-d="1" aria-label="${tr('More', 'Больше')}">+</button></span><button class="btn pri s" data-act="log">${tr('Record the run', 'Записать заход')}</button></div>
    ${r.length ? `<div class="rc-l">${r.slice(-10).map((x, i) => `<button data-act="unlog" data-i="${Math.max(0, r.length - 10) + i}" title="${tr('Remove this run', 'Убрать этот заход')}">${x}</button>`).join('')}</div>` : ''}</div>`;
};
const take = (icon, q, name, small, n) => `<div class="rc-t">${cell(icon, q, n ? `<span class="br">×${n}</span>` : '')}<div><b>${name}</b><small>${small}</small></div></div>`;

/** Puts the English texts of the game into the map data, once. */
function english(o, dict) { for (const k in o) if (typeof o[k] === 'string') { if (dict[o[k]]) o[k] = dict[o[k]]; } else if (o[k] && typeof o[k] === 'object') english(o[k], dict); }

function build(D, root) {
  const [X0, Z0, X1, Z1] = D.bounds, WW = X1 - X0, WH = Z1 - Z0, T = D.texts, B = D.buildings;
  const all = B.concat(D.extraBuildings || []);
  // cottages carry the same name in the game, the players number them
  const nameOf = i => ({ 1: tr('Cottage #3', 'Коттедж №3'), 3: tr('Cottage #5', 'Коттедж №5'), 4: tr('Cottage #4', 'Коттедж №4') }[i] || all[i]?.t || '');
  const by = (o, k) => { o[k] = (o[k] || 0) + 1; }, floors = {}, bushes = {}, locked = {}, zone = {};
  for (const p of D.plans) (floors[p.b] ||= []).push(p.f);
  for (const b in floors) { floors[b].sort((x, y) => x - y); if (floors[b].length < 2) delete floors[b]; }

  // ---- everything that is opened with something: rooms, the bank vault, two exhibits
  const doorKey = d => d.kind === 'vault' ? 'vault' : `${d.kind}:${d.n}`;
  const spots = [...D.doors.map(d => ({ ...d, id: doorKey(d), layer: d.kind === 'vault' ? 'ex' : d.kind })), ...D.exhibits.map(e => ({ ...e, id: `ex:${e.id}`, ex: EXHIBITS[e.id], kind: 'ex', layer: 'ex', n: '', zf: e.f }))];
  const spot = Object.fromEntries(spots.map(d => [d.id, d])), stuff = {};
  const at = k => stuff[k] ||= { safe: 0, bsafe: 0, pc: 0, cargo: 0, fixed: 0, bush: 0 };
  for (const d of spots) at(d.id);
  for (const t of D.things) at(t[5])[t[0]]++;
  for (const c of D.cargo) { if (c[7]) { at(c[7]).cargo++; by(locked, c[3]); if (c[8] === 'bush') at(c[7]).bush++; } if (c[8] === 'bush') by(bushes, c[3]); }
  for (const f of D.fixed) if (f.lock) at(f.lock).fixed++;
  const drills = k => stuff[k].safe + stuff[k].bsafe, places = k => stuff[k].cargo + stuff[k].fixed;
  const titleOf = d => d.ex ? d.ex.n : ROOMS[d.id].n || (d.kind === 'vip' ? tr('Keycard room', 'Комната по карте') : tr('Locked room', 'Закрытая комната'));
  const lockName = k => { const d = spot[k]; return k === 'vault' ? tr('Bank Vault', 'Хранилище банка') : `${d.kind === 'vip' ? (d.n === 4 || d.n === 5 ? tr('ID Card', 'ID-карта') : tr('Keycard', 'Ключ-карта')) : tr('Room Key', 'Ключ от комнаты')} ${tr('#', '№')}${d.n}`; };

  root.innerHTML = `<aside class="mp-l"><div class="tabs"><button class="tab s" data-act="side" data-id="layers"><span>${tr('Layers', 'Слои')}</span></button><button class="tab s" data-act="side" data-id="rooms"><span>${tr('Rooms ', 'Комнаты ')}<b class="cnt">${spots.length}</b></span></button></div><div class="mp-b scroll"></div></aside>
    <div class="mp-v"><div class="vp" tabindex="0" aria-label="${tr('Map of Looty Bay', 'Карта Лути-Бей')}"><svg class="base" preserveAspectRatio="none" aria-hidden="true"><g></g><g></g><g></g><g></g></svg><div class="marks"></div></div>
      <aside class="mp-c scroll" hidden></aside>
      <div class="tr-z"><button class="ib" data-act="zoom" data-d="1" aria-label="${tr('Zoom in', 'Ближе')}">${ico('Plus_Stroke')}</button><button class="ib" data-act="zoom" data-d="-1" aria-label="${tr('Zoom out', 'Дальше')}"><b>−</b></button><button class="ib" data-act="fit" aria-label="${tr('Whole map', 'Вся карта')}" title="${tr('Whole map', 'Вся карта')}">${ico('CircularArrows')}</button></div><div class="mp-s"></div></div>`;
  const vp = $('.vp', root), base = $('.base', root), [gBase, gFloor, gLocks, gPlan] = base.children, marks = $('.marks', root), card = $('.mp-c', root), side = $('.mp-b', root), scaleEl = $('.mp-s', root);

  // ---- vector map, floor plans, locked rooms
  const path = (g, d, cls, fill) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); if (cls) p.setAttribute('class', cls); if (fill) p.setAttribute('fill', fill); p.setAttribute('fill-rule', 'evenodd'); g.append(p); return p; };
  for (const l of D.layers) path(gBase, l.d, '', l.c);
  const plans = D.plans.map(p => {
    const g = document.createElementNS(NS, 'g'), [x0, z0, x1, z1] = B[p.b].box, fl = [p.f < 0 && path(gFloor, `M${x0} ${-z0}H${x1}V${-z1}H${x0}Z`, 'under'), p.fl && path(gFloor, p.fl, 'floor')].filter(Boolean);
    if (p.d) path(g, p.d, 'door'); path(g, p.w, 'wall'); gPlan.append(g);
    return { b: p.b, f: p.f, g, fl, locks: p.l.map(([lock, d]) => {
      const n = d.match(/-?[\d.]+/g).map(Number), xs = n.filter((_, i) => !(i % 2)), ys = n.filter((_, i) => i % 2);
      zone[lock] = [Math.min(...xs), -Math.max(...ys), Math.max(...xs), -Math.min(...ys)];
      return { lock, el: path(gLocks, d, 'lk ' + lock.split(':')[0]) };
    }) };
  });

  // ---- markers. b = building, f = floor, also = second floor the marker is seen on, near = only when zoomed in
  const layer = Object.fromEntries(ORDER.map(id => { const d = document.createElement('div'); marks.append(d); return [id, d]; })), M = [];
  const add = (id, x, z, cls, inner, html, extra = {}) => { const el = document.createElement('div'); el.className = 'm'; el.innerHTML = `<div class="mi ${cls}">${inner}</div>`; const m = { x, z, el, layer: id, html, b: null, f: null, also: null, lock: null, near: false, ...extra }; el._m = m; layer[id].append(el); M.push(m); return m; };
  const badge = (key, s) => `<span class="cb cb-${key}" style="width:${s}px;height:${s}px"><img src="${D.cicons[key].u}" alt=""></span>`;
  const bimg = (key, h) => { const i = D.icons[key]; return `<img src="${i.u}" width="${Math.round(h * i.w / i.h)}" height="${h}" alt="" draggable="false">`; };
  const head = (title, sub, icon = '') => `<div class="sec">${icon}<span>${title}</span><span class="r"><button class="ib" data-act="close" aria-label="${tr('Close', 'Закрыть')}">${ico('Icon_Cancel')}</button></span></div><p class="rc-s">${sub}</p>`;
  const sign = d => SV[d.kind], num = d => d.n && !ROOMS[d.id].n ? ` ${tr('#', '№')}${d.n}` : '';
  /** What a room needs, in small pictures: drills, computer for the USB tool, cargo places. */
  const needs = (d, full) => {
    const k = d.id, n = drills(k), p = places(k), a = avg(k), st = stuff[k];
    if (d.ex) return `<span>${d.ex.tool}</span>`;
    if (!n && !st.pc && !st.cargo) return full ? `<span>${ROOMS[k].loot.split(',')[0]}</span>` : '';
    return (k === 'vault' ? `<span>${tr('Drill', 'Бур')}</span>` : '') + (n ? `<span title="${tr('Mini Drills, one per safe', 'Мини-буры, по одному на сейф')}">${ico('Drill')}${n}</span>` : '') + (st.pc ? `<span title="${tr('Computer for the USB Hacking Tool', 'Компьютер для USB-взломщика')}">${USB}${st.pc}</span>` : '') +
      (full && p ? `<span title="${a === null ? tr('Cargo spots', 'Мест для груза') : tr('You find on average', 'В среднем находишь')}" class="${a === null ? '' : 'lime'}">${ico('Cargo')}${a === null ? p : dec(a)}</span>` : '');
  };
  const rowOf = d => `<button class="rc-d" data-act="room" data-id="${d.id}">${sign(d)(26)}<span>${esc(titleOf(d))}${num(d)}<small class="nd-s2">${needs(d, true)}</small></span></button>`;
  const toRoom = l => l ? `<div class="sec">${tr('Where it is', 'Где это')}</div>${rowOf(spot[l])}` : '';

  const roomHtml = d => {
    const k = d.id, st = stuff[k], r = ROOMS[k], n = drills(k), p = places(k), dr = NODE.mini_drill_1, key = KEYS[k];
    const where = `${esc(nameOf(d.b))}, ${d.zf !== d.f ? tr(`door on floor ${d.f}, room in the basement`, `дверь на ${d.f} этаже, комната в подвале`) : floorName(d.f)}`;
    const cargo = st.cargo && st.fixed ? tr(`${p}, ${st.fixed} of them always filled`, `${p}, из них ${st.fixed} заняты всегда`) : st.bush ? tr(`${p}, ${st.bush} of them for bushes`, `${p}, из них ${st.bush} под кусты`) : p;
    return head(titleOf(d) + num(d), where, sign(d)(24)) + `<div class="rc">${r.d ? `<p>${r.d}</p>` : ''}<div class="sec">${tr('Bring with you', 'Взять с собой')}</div>
      ${k === 'vault' ? take('drill_1', 4, tr('Drill', 'Бур'), tr('traded by the bartender, opens the vault door', 'меняют у бармена, открывает дверь хранилища')) : take(key[0], key[1], lockName(k), r.get || tr('look in the small safes that need a key', 'ищи в маленьких сейфах под ключ'))}
      ${n ? take('mini_drill_1', dr.q, tr(`Mini Drill, ${n} pcs`, `Мини-бур, ${n} шт.`), tr(`one per safe, ${st.bsafe ? DRILL.bsafe : DRILL.safe} seconds. ${usd(dr.b)} each${n > 1 ? `, ${usd(dr.b * n)} in total` : ''}`, `по одному на сейф, ${st.bsafe ? DRILL.bsafe : DRILL.safe} секунд. ${usd(dr.b)} за штуку${n > 1 ? `, всего ${usd(dr.b * n)}` : ''}`), n) : ''}
      ${st.pc ? take('usb_1_cumulative', 4, tr('USB Hacking Tool', 'USB-взломщик'), tr(`the computer inside gives it ${r.usb || '1–2'} of ${CHARGE.usb}`, `компьютер внутри даёт ему ${r.usb || '1–2'} из ${CHARGE.usb}`)) : ''}
      ${n ? take('tablet_1_cumulative', 3, tr('Code Tablet', 'Кодовый планшет'), tr(`charges ${Math.min(n, CHARGE.tablet)} of ${CHARGE.tablet}: 1 for every safe`, `зарядится на ${Math.min(n, CHARGE.tablet)} из ${CHARGE.tablet}: по 1 за каждый сейф`)) : ''}
      ${r.cells ? take('deposit_box_1_cumulative', 4, tr('Deposit Box Keys', 'Ключи от банковских ячеек'), tr(`${r.cells} deposit boxes give them ${r.cells} of ${CHARGE.keys}`, `${r.cells} ячеек дают им ${r.cells} из ${CHARGE.keys}`)) : ''}
      ${r.first ? `<div class="sec">${tr('Open first', 'Сначала открой')}</div>${rowOf(spot[r.first])}` : ''}
      <div class="sec">${tr('Inside', 'Внутри')}</div><dl>${n ? `<dt>${st.bsafe ? tr('Bank safes', 'Банковские сейфы') : tr('Large safes', 'Большие сейфы')}</dt><dd>${n}</dd>` : ''}${r.cells ? `<dt>${tr('Deposit boxes', 'Банковские ячейки')}</dt><dd>${r.cells}</dd>` : ''}${r.box ? `<dt>${tr('Cabinets, opened by hand', 'Шкафы, открываются руками')}</dt><dd>${r.box}</dd>` : ''}${st.pc ? `<dt>${tr('Computer', 'Компьютер')}</dt><dd>${st.pc}</dd>` : ''}${p ? `<dt>${tr('Cargo spots', 'Места для груза')}</dt><dd>${cargo}</dd>` : ''}</dl>
      ${r.loot ? `<p class="note">${tr(`Players found: ${r.loot}.`, `Попадаются: ${r.loot}.`)}</p>` : ''}${k === 'vault' ? rowOf(spot['vip:5']) : ''}
      ${st.cargo ? runsHtml(k, p) : ''}</div>`;
  };
  const exHtml = d => head(esc(d.ex.n), `${d.ex.what}: ${esc(nameOf(d.b))}, ${floorName(d.f)}`, SV.ex(24)) + `<div class="rc"><div class="sec">${tr('Bring with you', 'Взять с собой')}</div>${take(d.ex.i, d.ex.q, d.ex.tool, d.ex.get)}<p>${d.ex.d}</p>${d.ex.pic ? `<img class="rc-p" src="${pic(d.ex.pic)}" alt="">` : ''}</div>`;
  const safeHtml = s => head(tr(`Key safe #${s.n}`, `Сейф под ключ №${s.n}`), `${esc(nameOf(s.b))}, ${floorName(s.f)}`, SV.safe(24)) + `<div class="rc"><div class="sec">${tr('Bring with you', 'Взять с собой')}</div>${take(`safe_key_${s.n}`, 1, tr(`Safe Key #${s.n}`, `Ключ от сейфа №${s.n}`), tr('turns up when you search buildings', 'попадается при обыске зданий'))}<p>${esc(s.d)}</p><p class="note">${tr('It may hold a key to a locked room or a keycard. A drill does not work on this safe.', 'Внутри бывает ключ от закрытой комнаты или ключ-карта. Бур этот сейф не возьмёт.')}</p></div>`;
  const houseHtml = i => {
    const b = all[i], mine = spots.filter(d => d.b === i), safes = D.safes.filter(s => s.b === i), fx = {}, sum = { safe: 0, bsafe: 0, pc: 0 };
    for (const f of D.fixed) if (f.b === i) by(fx, f.k);
    for (const t of D.things) if (t[3] === i) sum[t[0]]++;
    const n = sum.safe + sum.bsafe, cargo = [b.n ? tr(`${many(b.n, 'cargo spot', 'cargo spots')}${locked[i] ? `, ${locked[i]} behind locked doors` : ''}`, `${b.n} ${plural(b.n, 'место', 'места', 'мест')} для груза${locked[i] ? `, ${locked[i]} за дверями` : ''}`) : '', bushes[i] ? tr(`${bushes[i]} for bushes`, `${bushes[i]} под кусты`) : ''].filter(Boolean).join(', ');
    return head(esc(nameOf(i)), cargo || tr('No cargo here', 'Груза здесь нет')) + `<div class="rc">${b.d ? `<p>${esc(b.d)}</p>` : ''}
      ${n || safes.length ? `<dl>${n ? `<dt>${tr('Large safes, one Mini Drill each', 'Больших сейфов, столько и мини-буров')}</dt><dd>${n}</dd>` : ''}${safes.length ? `<dt>${tr('Key safes', 'Сейфы под ключ')}</dt><dd>${safes.length}</dd>` : ''}${sum.pc ? `<dt>${tr('Computers for USB', 'Компьютеры для USB')}</dt><dd>${sum.pc}</dd>` : ''}</dl>` : ''}
      ${HOUSE_NOTE[i] ? `<p class="note">${HOUSE_NOTE[i]}</p>` : ''}
      ${mine.map(rowOf).join('')}
      ${safes.map(s => `<button class="rc-d" data-act="safe" data-n="${s.n}">${SV.safe(26)}<span>${tr(`Key safe #${s.n}`, `Сейф под ключ №${s.n}`)}<small>${floorName(s.f)}</small></span></button>`).join('')}
      ${Object.entries(fx).map(([k, x]) => `<div class="rc-d">${badge(k, 28)}<span>${esc(T.fixed[k].t)}<small>${tr(`${x} pcs, always here`, `${x} шт., лежат здесь всегда`)}</small></span></div>`).join('')}
      ${b.n ? runsHtml(`b:${i}`, b.n) : ''}</div>`;
  };

  for (const [x, z, y, b, k, e, f, lock, sp] of D.cargo) {
    const bush = sp === 'bush';
    add(bush ? 'bush' : 'cargo', x, z, bush ? 'cbm' : `dot ${lock ? lock.split(':')[0] : ''}`, bush ? badge('bush', 30) : '', () => head(bush ? tr('Bush spot', 'Место для куста') : tr('Cargo spot', 'Место для груза'), `${esc(nameOf(b))}, ${floorName(f)}, ${tr(`${k} of ${B[b].n}`, `${k} из ${B[b].n}`)}`) +
      `<div class="rc"><p>${bush ? tr('A hydroponic bed under a lamp. Mature bushes appear here, not boxes and bags.', 'Гидропонная грядка под лампой. Здесь появляются созревшие кусты, а не ящики и сумки.') : tr('Random cargo for the trunk appears here. The server decides which one, and the spot may be empty.', 'Здесь появляется случайный груз для багажника. Какой именно, решает сервер, место может быть и пустым.')}</p>${toRoom(lock)}<button class="btn no s" data-act="house" data-i="${b}">${tr('Whole building', 'Всё здание')}</button></div>`, { b, f, lock });
  }
  for (const [kind, x, z, b, f, lock] of D.things) {
    const pc = kind === 'pc', bank = kind === 'bsafe', r = ROOMS[lock];
    add(pc ? 'pc' : 'big', x, z, 'ic', SV[pc ? 'pc' : 'big'](22), () => head(pc ? tr('Computer', 'Компьютер') : bank ? tr('Bank safe', 'Банковский сейф') : tr('Large safe', 'Большой сейф'), `${esc(nameOf(b))}, ${floorName(f)}`, SV[pc ? 'pc' : 'big'](24)) + `<div class="rc"><div class="sec">${tr('Bring with you', 'Взять с собой')}</div>${pc ? take('usb_1_cumulative', 4, tr('USB Hacking Tool', 'USB-взломщик'), tr(`gets ${r.usb || '1–2'} of ${CHARGE.usb}`, `получит ${r.usb || '1–2'} из ${CHARGE.usb}`))
      : take('mini_drill_1', NODE.mini_drill_1.q, tr('Mini Drill', 'Мини-бур'), tr(`one for this safe, ${DRILL[kind]} seconds`, `один на этот сейф, ${DRILL[kind]} секунд`), 1) + take('tablet_1_cumulative', 3, tr('Code Tablet', 'Кодовый планшет'), tr(`gets 1 of ${CHARGE.tablet}`, `получит 1 из ${CHARGE.tablet}`))}${toRoom(lock)}</div>`, { b, f, lock, near: true });
  }
  for (const d of spots) add(d.layer, d.x, d.z, 'ic', sign(d)(28) + (d.n ? `<span class="nm">${d.n}</span>` : '') + `<span class="pl">${needs(d)}</span>`, () => d.ex ? exHtml(d) : roomHtml(d), { b: d.b, f: d.f, also: d.zf, id: d.id });
  for (const s of D.safes) add('safe', s.x, s.z, 'ic', SV.safe(24) + `<span class="nm">${s.n}</span>`, () => safeHtml(s), { b: s.b, f: s.f, id: `safe:${s.n}` });
  for (const s of D.fixed) add(s.k, s.x, s.z, 'cbm', badge(s.k, 28), () => head(esc(T.fixed[s.k].t), `${esc(nameOf(s.b))}, ${floorName(s.f)}, ${tr(`${s.i} of ${s.n}`, `${s.i} из ${s.n}`)}`) + `<div class="rc"><p>${esc(T.fixed[s.k].d)}</p><p class="note">${tr('This cargo is always here.', 'Здесь всегда этот груз.')}</p>${toRoom(s.lock)}</div>`, { b: s.b, f: s.f, lock: s.lock });
  D.events.forEach(([x, z], i) => add('event', x, z, 'ic', SV.star(28), () => head(esc(T.event_t), tr(`Event, spot ${i + 1} of ${D.events.length}`, `Событие, место ${i + 1} из ${D.events.length}`)) + `<div class="rc"><p>${esc(T.event_d)}</p><p>${esc(T.event_prep)}</p></div>`));
  for (const [x, z] of D.vans) add('van', x, z, 'ic', bimg('60', 30), () => head(esc(T.van_t), tr('Buys cargo', 'Скупщик грузов')) + `<div class="rc"><p>${esc(T.van_d)}</p></div>`);
  // doors, safes under a key and exhibits: they never disappear behind another floor, and never lie on top of each other
  const KEYED = ['room', 'vip', 'ex', 'safe', 'van'], keyed = M.filter(m => KEYED.includes(m.layer));
  for (const m of keyed) if (floors[m.b]) m.el.firstElementChild.insertAdjacentHTML('beforeend', `<span class="ft">${floorName(m.f)}</span>`);
  const icons = [];
  all.forEach((b, i) => { if (b.i && D.icons[b.i]) { const m = add('bicons', b.tx, b.tz, 'bicon', bimg(b.i, 28), () => houseHtml(i), { id: `b:${i}` }); m.icon = b.i; icons.push(m); } });

  // ---- floors: a bar over every building that has more than one
  const flOf = b => floors[b] ? (floors[b].includes(S.map.fl[b]) ? S.map.fl[b] : 1) : null;
  const bars = Object.keys(floors).map(Number).map(b => {
    const el = document.createElement('div'), [x0, z0, x1, z1] = B[b].box; el.className = 'fb'; el.hidden = true;
    el.innerHTML = `<b>${esc(nameOf(b))}</b>${floors[b].map(f => `<button data-act="floor" data-b="${b}" data-f="${f}">${f === -1 ? tr('Basement', 'Подвал') : f}${spots.filter(d => d.b === b && d.zf === f && d.n).map(d => `<i class="${d.kind}">${d.n}</i>`).join('')}</button>`).join('')}`;
    marks.append(el); return { b, el, x: (x0 + x1) / 2, z: z1, z0, half: 0 };
  });

  // ---- view: screen = (tx + (x - X0) * s, ty + (Z1 - z) * s)
  let s = 1, tx = 0, ty = 0, vw = 1, vh = 1, MINS = .1, iconH = 0, raf = 0, open = null, fly = 0, near = null;
  const measure = () => { vw = vp.clientWidth; vh = vp.clientHeight; }, fitScale = () => Math.min((vw - 24) / WW, (vh - 24) / WH);
  const fit = () => { measure(); s = fitScale(); MINS = s * .7; tx = (vw - WW * s) / 2; ty = (vh - WH * s) / 2; };
  const schedule = () => { raf ||= requestAnimationFrame(render); };
  const move = (el, x, z) => { el.style.transform = `translate(${(tx + (x - X0) * s).toFixed(1)}px,${(ty + (Z1 - z) * s).toFixed(1)}px)`; };
  /** Pushes markers of locked things apart until every one can be clicked; from close by they stand in their real places. */
  function spread() {
    const list = keyed.filter(m => !m.el.hidden && !layer[m.layer].hidden), wide = near;
    for (const m of list) { m.px = tx + (m.x - X0) * s; m.py = ty + (Z1 - m.z) * s; }
    for (let k = 0, hit = true; k < 40 && hit; k++) {
      hit = false;
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j], MIN = wide && a.el.classList.contains('far') && b.el.classList.contains('far') ? 76 : 40; let dx = b.px - a.px, dy = b.py - a.py; const d = Math.hypot(dx, dy);
        if (d >= MIN - .5) continue;
        if (d < .01) { dx = 1; dy = 0; } else { dx /= d; dy /= d; }
        const push = (MIN - d) / 2; a.px -= dx * push; a.py -= dy * push; b.px += dx * push; b.py += dy * push; hit = true;
      }
    }
    for (const m of list) m.el.style.transform = `translate(${m.px.toFixed(1)}px,${m.py.toFixed(1)}px)`;
  }
  function render() {
    raf = 0;
    s = clamp(s, MINS, MAXS); tx = clamp(tx, vw * .3 - WW * s, vw * .7); ty = clamp(ty, vh * .3 - WH * s, vh * .7);
    keep = { s, x: X0 + (vw / 2 - tx) / s, z: Z1 - (vh / 2 - ty) / s };
    if (near !== s >= NEAR) { near = s >= NEAR; marks.classList.toggle('near', near); apply(); }
    base.setAttribute('viewBox', `${X0 - tx / s} ${-Z1 - ty / s} ${vw / s} ${vh / s}`);
    const h = Math.round(clamp(26 + 5 * Math.log2(s), 22, 40));
    if (h !== iconH) { iconH = h; for (const m of icons) { const ic = D.icons[m.icon], im = m.el.querySelector('img'); im.height = h; im.width = Math.round(h * ic.w / ic.h); } }
    for (const m of M) if (!m.el.hidden && !layer[m.layer].hidden && !keyed.includes(m)) move(m.el, m.x, m.z);
    spread();
    if (near) for (const b of bars) {
      const free = vw - (card.hidden ? 0 : card.offsetWidth), bx = tx + (b.x - X0) * s, by = ty + (Z1 - b.z) * s, low = ty + (Z1 - b.z0) * s, w2 = (b.x - B[b.b].box[0]) * s;
      b.half ||= (b.el.lastElementChild.offsetLeft + b.el.lastElementChild.offsetWidth - b.el.firstElementChild.offsetLeft) / 2 + 10;
      const seen = low > 60 && by < vh && bx + w2 > 0 && bx - w2 < free;
      b.el.style.transform = `translate(${(seen ? clamp(bx, Math.min(b.half, free / 2), Math.max(free - b.half, free / 2)) : bx).toFixed(1)}px,${(seen ? Math.max(by, 42) : by).toFixed(1)}px)`;
    }
    const step = [2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find(x => x * s >= 70) || 500;
    scaleEl.innerHTML = `${tr(`${step} m`, `${step} м`)}<i style="width:${Math.round(step * s)}px"></i>`;
  }
  const zoomAt = (cx, cy, f) => { cancelAnimationFrame(fly); const ns = clamp(s * f, MINS, MAXS), k = ns / s; tx = cx - (cx - tx) * k; ty = cy - (cy - ty) * k; s = ns; schedule(); };
  /** Smoothly moves the point into the middle of the free part of the map. */
  function goTo(x, z, ns) {
    cancelAnimationFrame(fly);
    const w = vw - (card.hidden ? 0 : card.offsetWidth + 12), a = { s, cx: X0 + (w / 2 - tx) / s, cz: Z1 - (vh / 2 - ty) / s }, t0 = performance.now(), T1 = matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden ? 1 : 420;
    const step = t => { const p = clamp((t - t0) / T1, 0, 1), e = 1 - Math.pow(1 - p, 3); s = a.s * Math.pow(ns / a.s, e); const cx = a.cx + (x - a.cx) * e, cz = a.cz + (z - a.cz) * e; tx = w / 2 - (cx - X0) * s; ty = vh / 2 - (Z1 - cz) * s; render(); if (p < 1) fly = requestAnimationFrame(step); };
    step(t0 + (T1 === 1 ? 1 : 0));
  }
  /** Shows a box of the map [x0, z0, x1, z1] as large as fits next to the card. */
  const goBox = ([x0, z0, x1, z1], part, max) => goTo((x0 + x1) / 2, (z0 + z1) / 2, clamp(Math.min((vw - (card.hidden ? 0 : card.offsetWidth)) * part / (x1 - x0), vh * part / (z1 - z0)), NEAR * 1.2, max));

  // ---- card on the right
  function show(m) {
    open?.el.classList.remove('sel'); open = m; card.hidden = !m;
    if (m) { m.el.classList.add('sel'); card.innerHTML = m.html(); card.scrollTop = 0; }
    for (const p of plans) for (const l of p.locks) l.el.classList.toggle('sel', !!m && (l.lock === m.id || l.lock === m.lock));
    for (const r of side.querySelectorAll('.rl')) r.classList.toggle('on', r.dataset.id === m?.id);
  }
  const redraw = () => { if (open) { const y = card.scrollTop; card.innerHTML = open.html(); card.scrollTop = y; } };
  /** Turns on the layers and the floor the marker needs. */
  function reveal(m) {
    const f = spot[m.id]?.zf ?? m.f, want = [m.layer, m.lock && spot[m.lock].layer].filter(Boolean); let ch = false;
    for (const id of want) if (S.map.off[id]) { delete S.map.off[id]; ch = true; }
    if (floors[m.b] && flOf(m.b) !== f) { S.map.fl[m.b] = f; ch = true; }
    if (ch) { save(); apply(); drawSide(); }
  }
  const mark = id => M.find(x => x.id === id);
  function openRoom(id) { const m = mark(id); if (!m) return; reveal(m); show(m); goBox(zone[id] || [m.x - 12, m.z - 9, m.x + 12, m.z + 9], .5, 13); }
  function openHouse(i) { const m = mark(`b:${i}`); if (!m) return; show(m); if (B[i]) goBox(B[i].box, .8, 9); else goTo(m.x, m.z, 4); }
  /** A click on the map: from far away it also comes closer, near it only opens the card. */
  function pickMark(m) {
    if (!m) return show(null);
    if (near) { reveal(m); show(m); return; }
    if (spot[m.id] || m.layer === 'safe') openRoom(m.id); else if (m.layer === 'bicons') openHouse(+m.id.slice(2)); else { reveal(m); show(m); }
  }

  // ---- pointer: drag, pinch, wheel, click
  const ptrs = new Map(); let g = null, moved = 0, hit = null, from = null;
  const local = e => { const r = vp.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const mid = () => { const p = [...ptrs.values()]; return { x: p.reduce((a, q) => a + q.x, 0) / p.length, y: p.reduce((a, q) => a + q.y, 0) / p.length, d: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 }; };
  const begin = () => { g = ptrs.size ? { c: mid(), tx, ty, s } : null; };
  vp.addEventListener('pointerdown', e => { if (e.button > 0 || e.target.closest('.fb')) return; cancelAnimationFrame(fly); vp.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, local(e)); if (ptrs.size === 1) { moved = 0; from = local(e); hit = e.target.closest('.m'); } begin(); });
  vp.addEventListener('pointermove', e => {
    const was = ptrs.get(e.pointerId); if (!was || !g) return;
    const p = local(e); moved = Math.max(moved, ptrs.size > 1 ? 99 : Math.hypot(p.x - from.x, p.y - from.y)); ptrs.set(e.pointerId, p);
    const c = mid(), ns = g.c.d && c.d ? clamp(g.s * c.d / g.c.d, MINS, MAXS) : g.s, k = ns / g.s;
    s = ns; tx = c.x - (g.c.x - g.tx) * k; ty = c.y - (g.c.y - g.ty) * k; if (moved > 4) vp.classList.add('drag'); schedule();
  });
  const end = e => { if (!ptrs.delete(e.pointerId)) return; if (!ptrs.size) { vp.classList.remove('drag'); if (e.type === 'pointerup' && moved < 6) pickMark(hit?._m || null); hit = null; } begin(); };
  vp.addEventListener('pointerup', end); vp.addEventListener('pointercancel', end);
  vp.addEventListener('wheel', e => { e.preventDefault(); const p = local(e); zoomAt(p.x, p.y, Math.exp(-(e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY) * .0016)); }, { passive: false });
  vp.addEventListener('dblclick', e => { if (e.target.closest('.m, .fb')) return; const p = local(e); zoomAt(p.x, p.y, 2); });
  vp.addEventListener('keydown', e => {
    if (e.target !== vp) return;
    const a = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key];
    if (a) { tx += a[0]; ty += a[1]; schedule(); } else if ('+=-_'.includes(e.key)) zoomAt(vw / 2, vh / 2, '+='.includes(e.key) ? 1.5 : 1 / 1.5); else return;
    e.preventDefault();
  });
  const esc1 = e => { if (e.key === 'Escape' && open && !document.querySelector('.modal')) show(null); };
  addEventListener('keydown', esc1);

  // ---- layers
  const nRoom = spots.filter(d => d.kind === 'room').length, nVip = spots.filter(d => d.kind === 'vip').length;
  const FILTERS = [
    ['cargo', tr('Random cargo', 'Случайный груз'), D.cargo.filter(c => !c[8]).length, SV.dot(20)], ['rooms', tr('Room walls', 'Стены комнат'), new Set(D.plans.map(p => p.b)).size, SV.rooms(20)],
    ['room', tr('Key rooms', 'Комнаты под ключ'), nRoom, SV.room(22)], ['vip', tr('Keycard rooms', 'Комнаты по карте'), nVip, SV.vip(22)], ['ex', tr('Vault and exhibits', 'Хранилище и экспонаты'), spots.length - nRoom - nVip, SV.ex(22)],
    ['big', tr('Mini Drill safes', 'Сейфы под мини-бур'), D.things.filter(t => t[0] !== 'pc').length, SV.big(22)], ['safe', tr('Key safes', 'Сейфы под ключ'), D.safes.length, SV.safe(22)], ['pc', tr('Computers for USB', 'Компьютеры для USB'), D.things.filter(t => t[0] === 'pc').length, SV.pc(22)], ['van', tr('Smuggler\'s Vans', 'Фургоны контрабандиста'), D.vans.length, bimg('60', 22)],
    ['bush', tr('Bushes', 'Кусты'), D.cargo.filter(c => c[8] === 'bush').length, badge('bush', 24)], ['bank', tr('Bank Money Bags', 'Банковские сумки'), D.fixed.filter(f => f.k === 'bank').length, badge('bank', 24)], ['gun', tr('Weapon parts', 'Оружейные детали'), D.fixed.filter(f => f.k === 'gun').length, badge('gun', 24)], ['event', tr(`${T.valuable}, event`, `${T.valuable}, событие`), D.events.length, SV.star(22)],
  ];
  S.map.off ||= {}; S.map.fl ||= {}; S.map.side ||= 'layers'; S.map.sort ||= 'n'; delete S.map.floor;
  const on = id => !S.map.off[id], lockOn = l => !l || on(spot[l].layer);
  function apply() {
    // from far away every floor is shown at once, near only the chosen one
    const okF = m => !near || !floors[m.b] || flOf(m.b) === m.f || flOf(m.b) === m.also;
    for (const id of ORDER) if (id !== 'bicons') layer[id].hidden = !on(id);
    for (const m of M) m.el.hidden = (!okF(m) && !KEYED.includes(m.layer)) || (m.near && !near) || (m.layer === 'cargo' && !lockOn(m.lock));
    for (const m of keyed) m.el.classList.toggle('far', !okF(m));      // on another floor: pale, a click goes there
    for (const p of plans) {
      const now = !floors[p.b] || p.f === flOf(p.b), wall = now && on('rooms') ? '' : 'none';
      p.g.style.display = wall; for (const e of p.fl) e.style.display = wall;
      for (const k of p.locks) k.el.style.display = now && lockOn(k.lock) ? '' : 'none';
    }
    for (const b of bars) { b.el.hidden = !near || !on('rooms'); for (const x of b.el.querySelectorAll('button')) x.setAttribute('aria-pressed', +x.dataset.f === flOf(b.b)); }
    if (open && (open.el.hidden || layer[open.layer].hidden)) show(null);
    schedule();
  }
  function drawSide() {
    for (const t of root.querySelectorAll('[data-act=side]')) t.setAttribute('aria-selected', t.dataset.id === S.map.side);
    if (S.map.side === 'rooms') {
      const rank = d => ({ room: 0, vip: 100, vault: 200, ex: 300 }[d.kind] + (d.n || 0)), val = { n: rank, cargo: d => -places(d.id), safe: d => -drills(d.id), avg: d => -(avg(d.id) ?? -1) }[S.map.sort];
      side.innerHTML = `<div class="seg">${[['n', tr('Number', 'Номер')], ['safe', tr('Drills', 'Буры')], ['cargo', tr('Cargo', 'Груз')], ['avg', tr('Average', 'Среднее')]].map(([k, n]) => `<button data-act="sort" data-k="${k}" aria-pressed="${S.map.sort === k}">${n}</button>`).join('')}</div>` + [...spots].sort((a, b) => val(a) - val(b) || rank(a) - rank(b)).map(d => {
        const own = d.ex?.n || ROOMS[d.id]?.n;
        return `<button class="rl ${open?.id === d.id ? 'on' : ''}" data-act="room" data-id="${d.id}"><span class="rl-k">${sign(d)(32)}${d.n ? `<span class="nm">${d.n}</span>` : ''}</span><span class="rl-n"><b>${esc(own || nameOf(d.b))}</b>${own ? `<small>${esc(nameOf(d.b))}</small>` : ''}</span><span class="rl-i">${needs(d, true)}</span></button>`;
      }).join('') + `<p class="note rl-h">${ico('Drill')}${tr(` Mini Drills, ${USB} computer for USB, ${ico('Cargo')} cargo spots, or the average after your runs`, ` мини-буры, ${USB} компьютер для USB, ${ico('Cargo')} места для груза, а после твоих заходов среднее`)}</p>`;
      return;
    }
    side.innerHTML = `${FILTERS.map(([id, n, c, i], k) => (k === 9 ? `<p class="note fl-h">${tr('Always the same cargo here', 'Здесь всегда один вид груза')}</p>` : '') + `<button class="fl" data-act="layer" data-id="${id}" aria-pressed="${on(id)}"><span>${i}</span>${esc(n)}<b>${c}</b></button>`).join('')}
      <div class="row"><button class="btn no s" data-act="allon">${tr('Show all', 'Показать всё')}</button><button class="btn no s" data-act="alloff">${tr('Hide all', 'Скрыть всё')}</button></div>
      <p class="note fl-h">${tr('Basements, floors, safes and computers show up when you zoom in on a building. The floor switch is above it.', 'Подвалы, этажи, сейфы и компьютеры видны, когда приблизишь здание. Этаж переключается над ним.')}</p>
      <details><summary>${tr('Which cargo is in which building', 'Какой груз в каком здании')}</summary><p>${tr('The server decides what appears at a normal spot. But store boxes are named after the store:', 'Что появится на обычном месте, решает сервер. Но ящики магазинов называются по магазину:')}</p><ul>${T.prof.map(([a, b]) => `<li>${esc(a)}: ${esc(LANG === 'ru' ? b.toLowerCase() : b)}</li>`).join('')}</ul></details>
      <details><summary>${tr('Keys and locks', 'Ключи и замки')}</summary><p>${esc(T.codex_keys)}</p><p>${tr('A Safe Key opens one safe, which may hold a key to a locked room. Behind that door stand large safes: each one needs a Mini Drill.', 'Ключ от сейфа открывает один сейф, внутри бывает ключ от закрытой комнаты. За дверью стоят большие сейфы: на каждый нужен мини-бур.')}</p></details>`;
  }
  delegate(root, {
    side: el => { S.map.side = el.dataset.id; save(); drawSide(); }, sort: el => { S.map.sort = el.dataset.k; save(); drawSide(); },
    layer: el => { const id = el.dataset.id; if (on(id)) S.map.off[id] = 1; else delete S.map.off[id]; save(); apply(); drawSide(); },
    floor: el => { S.map.fl[el.dataset.b] = +el.dataset.f; save(); apply(); },
    allon: () => { S.map.off = {}; save(); apply(); drawSide(); }, alloff: () => { for (const [id] of FILTERS) S.map.off[id] = 1; save(); apply(); drawSide(); },
    zoom: el => zoomAt(vw / 2, vh / 2, +el.dataset.d > 0 ? 1.6 : 1 / 1.6), fit: () => { cancelAnimationFrame(fly); fit(); schedule(); }, close: () => show(null),
    room: el => openRoom(el.dataset.id), safe: el => openRoom(`safe:${el.dataset.n}`), house: el => openHouse(+el.dataset.i),
    found: el => { const r = el.closest('.rc-r'), k = r.dataset.key; typed[k] = clamp((typed[k] ?? 0) + +el.dataset.d, 0, +r.dataset.max); r.querySelector('output').textContent = typed[k]; },
    log: el => { const k = el.closest('.rc-r').dataset.key; S.rooms[k] = [...runs(k), typed[k] ?? 0].slice(-200); delete typed[k]; save(); redraw(); if (S.map.side === 'rooms') drawSide(); },
    unlog: el => { const k = el.closest('.rc-r').dataset.key; S.rooms[k] = runs(k).filter((_, i) => i !== +el.dataset.i); if (!S.rooms[k].length) delete S.rooms[k]; save(); redraw(); if (S.map.side === 'rooms') drawSide(); },
  });

  drawSide(); fit();
  if (keep) { const k = keep; s = k.s; tx = vw / 2 - (k.x - X0) * s; ty = vh / 2 - (Z1 - k.z) * s; }
  render();
  const ro = new ResizeObserver(() => { const w = vw, h = vh; measure(); if (vw < 50 || (w === vw && h === vh)) return; const cx = X0 + (w / 2 - tx) / s, cz = Z1 - (h / 2 - ty) / s; MINS = fitScale() * .7; tx = vw / 2 - (cx - X0) * s; ty = vh / 2 - (Z1 - cz) * s; schedule(); });
  ro.observe(vp);
  return () => { ro.disconnect(); removeEventListener('keydown', esc1); cancelAnimationFrame(raf); cancelAnimationFrame(fly); };
}

export default {
  id: 'map', n: tr('Map', 'Карта'), title: tr('Looty Bay', 'Лути-Бей'), ico: 'Location',
  keys: () => [[tr('Wheel', 'Колесо'), tr('Zoom', 'Масштаб')], [tr('Drag', 'Тяни'), tr('Move', 'Двигать')], [tr('LMB', 'ЛКМ'), tr('Details', 'Подробнее')], ['Esc', tr('Close', 'Закрыть')]],
  foot: tr('Plans and points come from the game files, build of 23 Nov 2026. Finds: ROB RUN Wiki, MetaForge', 'Планы и точки из файлов игры, сборка от 23.11.2026. Находки: ROB RUN Wiki, MetaForge'),
  mount(root) {
    let off = null, dead = false;
    root.innerHTML = `<p class="note">${tr('Loading the map…', 'Загружаю карту…')}</p>`;
    Promise.all([import('../data/map.js'), LANG === 'ru' ? null : import('../data/map-en.js')]).then(([m, en]) => { if (dead) return; if (en) english(m.default, en.default); off = build(m.default, root); });
    return () => { dead = true; off?.(); };
  },
};

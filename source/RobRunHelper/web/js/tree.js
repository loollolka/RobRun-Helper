// The Shipments tree, laid out like the game's own screen: a white line in the middle, Lenny in the centre,
// branches grow up and down from their photos. Sizes are the game's at 1920x1080, only the empty gaps are shorter.
import { G, NODE, S, $, save, img, ico, esc, usd, short, bump, delegate, tips, toast, clamp, years, plural, many } from './core.js';
import { tr } from './lang.js';
import { lineOf, LINES } from './calc.js';

const T = 84, PX = 100, PY = 128;                       // tile, column step, row step
const PW = 124, UP = { photo: -108, from: -108, bus: -140, root: -200 }, DOWN = { photo: -14, from: 154, bus: 184, root: 230 };
const kids = {};
for (const n of G.nodes) if (n.p) (kids[n.p] ||= []).push(n.id);

/** Tile positions: x, y = left top corner; the line of the tree is y = 0, Lenny stands at x = 0. */
const { pos, heads, box } = (() => {
  const pos = {}, heads = [];
  const local = br => {
    const at = {};
    const place = (id, c, r) => { at[id] = [c, r]; let next = c; (kids[id] || []).forEach((k, i) => { next = place(k, i ? next : c, r + 1); }); return Math.max(next, c + 1); };
    const w = br.roots.reduce((c, id) => place(id, c, 0), 0);
    return { at, w };
  };
  const run = { 'up-1': 0, 'up1': 0, 'down-1': 0, 'down1': 0 }, GAP = .8, MID = 150;
  // branches of the left half are listed from the edge to the centre, so walk them backwards
  const order = G.branches.map((b, i) => i).sort((a, b) => (G.branches[a].side < 0 ? -a : a) - (G.branches[b].side < 0 ? -b : b));
  for (const i of order) {
    const b = G.branches[i], { at, w } = local(b), key = b.dir + b.side, up = b.dir === 'up';
    const x0 = b.side > 0 ? MID + run[key] * PX : -MID - (run[key] + w) * PX + (PX - T);
    run[key] += w + GAP;
    let x1 = x0, depth = 0;
    for (const id in at) {
      const [c, r] = at[id], x = x0 + c * PX;
      pos[id] = { x, y: up ? UP.root - T - r * PY : DOWN.root + r * PY, up };
      x1 = Math.max(x1, x + T); depth = Math.max(depth, r);
    }
    heads[i] = { x: (x0 + x1) / 2, up, x0, x1, y0: up ? UP.root - T - depth * PY : -24, y1: up ? 66 : DOWN.root + T + depth * PY };
  }
  // photos of an upper and a lower branch must not cover each other
  for (const h of heads) if (!h.up) for (const u of heads) if (u.up && Math.abs(u.x - h.x) < PW + 26) h.x = u.x + (h.x0 + h.x1 < 2 * u.x || u.x - h.x0 > h.x1 - u.x ? -1 : 1) * (PW + 26);
  const xs = heads.flatMap(h => [h.x0, h.x1]), ys = heads.flatMap(h => [h.y0, h.y1]);
  return { pos, heads, box: { x0: Math.min(...xs) - 60, x1: Math.max(...xs) + 60, y0: Math.min(...ys) - 20, y1: Math.max(...ys) + 20 } };
})();

export const chain = id => { const out = []; for (let n = NODE[id]; n; n = NODE[n.p]) out.unshift(n.id); return out; };
const below = id => (kids[id] || []).flatMap(k => [k, ...below(k)]);
const isOpen = id => !!S.tree.open[id];
const canOpen = id => !NODE[id].p || isOpen(NODE[id].p);
/** The numeral on a tile. Level I is written only on furniture and production, like in the game. */
const tier = n => n.l > 1 ? ['II', 'III'][n.l - 2] : ['furniture', 'lab'].includes(G.branches[n.br].id) ? 'I' : '';

/** Left click: opens the node with everything before it, or closes it with everything after it. */
function toggle(id) {
  const o = S.tree.open;
  if (o[id]) {
    const old = { ...o }, gone = [id, ...below(id)].filter(isOpen);
    for (const g of gone) delete o[g];
    if (gone.length > 2) toast(tr(`Locked: ${many(gone.length, 'item', 'items')}`, `Закрыто: ${gone.length} ${plural(gone.length, 'товар', 'товара', 'товаров')}`), tr('Everything after it was locked as well.', 'Вместе с ним закрылось всё, что шло после.'), NODE[id].i, NODE[id].q, 7000, [tr('Undo', 'Вернуть'), () => { S.tree.open = old; save(); }]);
  } else for (const c of chain(id)) o[c] = 1;
  save();
}

const line = (id, cls) => {
  const p = pos[id], par = NODE[id].p, cx = p.x + T / 2;
  if (!par) { const d = p.up ? UP : DOWN; return `<path class="${cls}" d="M${heads[NODE[id].br].x} ${d.from}V${d.bus}H${cx}V${d.root}"/>`; }   // from the photo to a root
  const q = pos[par], from = p.up ? q.y : q.y + T, to = p.up ? p.y + T : p.y;
  return `<path class="${cls}" d="M${q.x + T / 2} ${from}V${(from + to) / 2}H${cx}V${to}"/>`;
};

const tipHtml = el => {
  const n = NODE[el.closest('.nd')?.dataset.id];
  if (!n) return '';
  const k = S.tree.have[n.id] || 0, L = LINES.find(l => l[0] === lineOf(n.id))[1], need = [];
  if (n.p && !isOpen(n.p)) need.push(['Lock', tr(`First: ${NODE[n.p].n}`, `Сначала «${NODE[n.p].n}»`), 0]);
  if (n.l) need.push(['House', tr(`Settlement of level ${n.l} or higher`, `Поселение уровня ${n.l} или выше`), 1]);
  if (n.j) need.push(['Term_Imprisonment', tr(`Jail time: ${years(n.j)}`, `Срок заключения: ${years(n.j)}`), S.money.total >= n.j]);
  return `<h4 class="qn${n.q}">${esc(n.n)}</h4>${n.d ? `<p class="d">${esc(n.d)}</p>` : ''}
    <div class="tp"><span><small>${tr('Unlock', 'Открыть')}</small>${n.r ? usd(n.r) : tr('free', 'бесплатно')}</span><span><small>${tr('Buy', 'Купить')}</small>${usd(n.b)}</span></div>
    <dl>${n.r ? `<dt>${tr('To the sentence for unlocking', 'К сроку за открытие')}</dt><dd class="lime">+${usd(n.r)}</dd>` : ''}<dt>${tr(`To the sentence for each (${L.toLowerCase()})`, `К сроку за штуку (${L.toLowerCase()})`)}</dt><dd class="lime">+${usd(n.s)}</dd>${k ? `<dt>${tr(`Bought: ${k}`, `Куплено ${k} шт.`)}</dt><dd>${usd(k * n.s)}</dd>` : ''}</dl>
    ${need.length ? `<div class="rq">${need.map(([i, t, ok]) => `<div class="${ok ? '' : 'redt'}">${ico(i)}${esc(t)}</div>`).join('')}</div>` : ''}`;
};

export function mountTree(root) {
  root.innerHTML = `
    <div class="tr-top"><div class="tabs" role="tablist">${G.branches.map((b, i) => `<button class="tab s" role="tab" data-act="jump" data-i="${i}"><span>${b.n}</span></button>`).join('')}</div></div>
    <div class="tr-view" tabindex="0" aria-label="${tr('Shipments tree', 'Ветка поставок')}">
      <div class="tr-m"><div class="tr-c">
        <svg class="tr-l" style="left:${box.x0}px;top:${box.y0}px" width="${box.x1 - box.x0}" height="${box.y1 - box.y0}" viewBox="${box.x0} ${box.y0} ${box.x1 - box.x0} ${box.y1 - box.y0}"></svg>
        <div class="ph lenny" style="left:-80px;top:-92px"><img src="img/art/vendor.webp" alt="${tr('Lenny', 'Ленни')}" draggable="false"></div>
        ${G.branches.map((b, i) => `<button class="ph ${heads[i].up ? 'up' : ''}" data-act="jump" data-i="${i}" style="left:${heads[i].x - PW / 2}px;top:${heads[i].up ? UP.photo : DOWN.photo}px"><span>${b.n}</span><img src="img/art/${b.img.toLowerCase()}.webp" alt="" draggable="false"></button>`).join('')}
        ${G.nodes.map(n => { const p = pos[n.id], t = tier(n); return `<div class="nd ${G.branches[n.br].id === 'guns' ? 'gun' : ''}" role="button" tabindex="0" data-act="node" data-tip data-gap="34" data-id="${n.id}" style="left:${p.x}px;top:${p.y}px" aria-label="${esc(n.n)}">${img(n.i)}${t ? `<span class="nd-l">${t}</span>` : ''}${n.j ? `<span class="nd-j">${ico('Term_Imprisonment')}${n.j}</span>` : ''}<span class="nd-k"></span><span class="nd-n">${esc(n.n)}</span>
          <span class="nd-s"><button type="button" tabindex="-1" data-act="buy" data-d="-1" aria-label="${tr('Less', 'Меньше')}">−</button><output>0</output><button type="button" tabindex="-1" data-act="buy" data-d="1" aria-label="${tr('More', 'Больше')}">+</button></span></div>`; }).join('')}
      </div></div>
      <label class="tr-find">${ico('Search')}<input class="inp" type="search" placeholder="${tr('Find an item', 'Найти товар')}" aria-label="${tr('Find an item', 'Найти товар')}"></label>
      <div class="tr-sum"></div>
      <div class="tr-z"><button class="ib" data-act="zoom" data-d="1" aria-label="${tr('Zoom in', 'Ближе')}">${ico('Plus_Stroke')}</button><button class="ib" data-act="zoom" data-d="-1" aria-label="${tr('Zoom out', 'Дальше')}"><b>−</b></button><button class="ib" data-act="fit" aria-label="${tr('All branches at once', 'Все ветки сразу')}" title="${tr('All branches at once', 'Все ветки сразу')}">${ico('CircularArrows')}</button></div>
    </div>`;
  const view = $('.tr-view', root), canvas = $('.tr-c', root), svg = $('.tr-l', root), sum = $('.tr-sum', root);
  const els = Object.fromEntries([...canvas.querySelectorAll('.nd')].map(e => [e.dataset.id, e]));

  // ---- state → tiles and lines
  function paint() {
    let spent = 0, cnt = 0, have = 0;
    const lo = [], hi = [];
    for (const n of G.nodes) {
      const e = els[n.id], open = isOpen(n.id), can = open || canOpen(n.id), k = S.tree.have[n.id] || 0;
      e.classList.toggle('open', open); e.classList.toggle('can', can && !open); e.setAttribute('aria-pressed', open);
      e.classList.toggle('jail', !!n.j && S.money.total < n.j);
      e.querySelector('.nd-k').textContent = k ? `×${k}` : ''; e.querySelector('output').textContent = k;
      (can ? hi : lo).push(line(n.id, can ? 'on' : ''));
      if (open) { spent += n.r; cnt++; }
      have += k * n.s;
    }
    svg.innerHTML = `<path class="mid" d="M${box.x0 + 40} 0H${box.x1 - 40}"/>` + lo.join('') + hi.join('');
    sum.innerHTML = `<span><small>${tr('Unlocked', 'Открыто')}</small><b>${tr(`${cnt} of ${G.nodes.length}`, `${cnt} из ${G.nodes.length}`)}</b></span><span><small>${tr('For unlocking', 'За открытие')}</small><b>${short(spent)}</b></span><span><small>${tr('For purchases', 'За покупки')}</small><b>${short(have)}</b></span>${cnt || have ? `<button class="ib" data-act="wipe" aria-label="${tr('Clear everything', 'Очистить всё')}" title="${tr('Clear everything', 'Очистить всё')}">${ico('Icon_Cancel')}</button>` : ''}`;
  }

  // ---- view
  let s = 1, tx = 0, ty = 0, cur = clamp(+S.tabs.branch || 0, 0, 7);
  const put = () => {
    const w = view.clientWidth, h = view.clientHeight;
    s = clamp(s, .14, 1.8);
    tx = clamp(tx, w * .6 - box.x1 * s, w * .4 - box.x0 * s); ty = clamp(ty, h * .6 - box.y1 * s, h * .4 - box.y0 * s);
    canvas.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${s.toFixed(4)})`; canvas.style.setProperty('--is', (1 / s).toFixed(3));
  };
  const glide = () => { canvas.classList.add('glide'); clearTimeout(glide.t); glide.t = setTimeout(() => canvas.classList.remove('glide'), 380); };
  function show(b, soft) {
    const w = view.clientWidth, h = view.clientHeight;
    s = Math.min(1.15, (w - 40) / (b.x1 - b.x0), (h - 26) / (b.y1 - b.y0));
    tx = w / 2 - (b.x0 + b.x1) / 2 * s; ty = h / 2 - (b.y0 + b.y1) / 2 * s;
    if (soft) glide();
    put();
  }
  function jump(i, soft = true) {
    cur = i; S.tabs.branch = i; save();
    root.querySelectorAll('.tab[data-i]').forEach(t => t.setAttribute('aria-selected', +t.dataset.i === i));
    show(heads[i], soft);
  }
  const zoom = (cx, cy, f) => { const n = clamp(s * f, .14, 1.8), k = n / s; tx = cx - (cx - tx) * k; ty = cy - (cy - ty) * k; s = n; put(); };

  let drag = null, moved = 0;
  view.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('.tr-z,.tr-sum,.tr-find')) return;
    moved = 0; drag = { x: e.clientX, y: e.clientY, tx, ty, id: e.pointerId };
  });
  view.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!(e.buttons & 1)) { drag = null; return; }
    moved = Math.max(moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
    if (moved < 5) return;
    if (!view.hasPointerCapture(e.pointerId)) view.setPointerCapture(e.pointerId);
    view.classList.add('drag'); tx = drag.tx + e.clientX - drag.x; ty = drag.ty + e.clientY - drag.y; put();
  });
  const up = () => { drag = null; view.classList.remove('drag'); };
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  view.addEventListener('wheel', e => { e.preventDefault(); const r = view.getBoundingClientRect(); zoom(e.clientX - r.left, e.clientY - r.top, Math.exp(-(e.deltaMode ? e.deltaY * 33 : e.deltaY) * .0014)); }, { passive: false });
  view.addEventListener('contextmenu', e => { const n = e.target.closest('.nd'); if (n) { e.preventDefault(); bump(S.tree.have, n.dataset.id, e.shiftKey ? -1 : 1, 999); save(); retip(); } });
  view.addEventListener('keydown', e => {
    const n = e.target.closest?.('.nd');
    if (n && (e.key === 'Enter' || e.key === ' ')) toggle(n.dataset.id);
    else if (n && (e.key === '+' || e.key === '=' || e.key === '-')) { bump(S.tree.have, n.dataset.id, e.key === '-' ? -1 : 1, 999); save(); }
    else if (e.key.startsWith('Arrow') && e.target === view) { const d = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] }[e.key]; tx += d[0]; ty += d[1]; put(); } else return;
    e.preventDefault();
  });

  delegate(root, {
    jump: el => { if (moved < 5 || el.classList.contains('tab')) jump(+el.dataset.i); },
    node: (el, e) => { if (moved < 5 && !e.target.closest('.nd-s')) toggle(el.dataset.id); },
    buy: el => { if (moved < 5) { bump(S.tree.have, el.closest('.nd').dataset.id, +el.dataset.d, 999); save(); retip(); } },
    zoom: el => { glide(); zoom(view.clientWidth / 2, view.clientHeight / 2, +el.dataset.d > 0 ? 1.35 : 1 / 1.35); },
    fit: () => show(box, true),
    wipe: () => {
      const old = structuredClone(S.tree); S.tree.open = {}; S.tree.have = {}; save();
      toast(tr('Tree cleared', 'Ветка очищена'), tr('Unlocked and bought items were reset.', 'Открытое и купленное сброшено.'), '', 1, 9000, [tr('Undo', 'Вернуть'), () => { S.tree = old; save(); }]);
    },
  });
  const retip = tips(view, tipHtml);

  const find = $('.tr-find input', root);
  find.addEventListener('input', () => {
    const q = find.value.trim().toLowerCase();
    canvas.classList.toggle('finding', !!q);
    const hit = G.nodes.filter(n => q && n.n.toLowerCase().includes(q));
    for (const n of G.nodes) els[n.id].classList.toggle('hit', hit.includes(n));
    if (hit.length) {
      const xs = hit.map(n => pos[n.id].x), ys = hit.map(n => pos[n.id].y);
      show({ x0: Math.min(...xs) - 260, x1: Math.max(...xs) + T + 260, y0: Math.min(...ys) - 160, y1: Math.max(...ys) + T + 160 }, true);
    }
  });

  paint(); jump(cur, false);
  const ro = new ResizeObserver(() => show(heads[cur])); ro.observe(view);
  return { paint, stop: () => ro.disconnect() };
}

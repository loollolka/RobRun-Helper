// "Коллекции": what to look for, what is missing and what not to sell.
import { G, S, $, save, ico, esc, usd, short, hyph, bump, cell, delegate, onChange, tips, toast } from './core.js';
import { COLL, BULK } from './rules.js';

const SETS = G.sets.map((s, i) => ({ i, t: s.t, need: s.x ? [...s.i, [s.x, BULK]] : s.i }));
const FIRST = COLL.map((_, t) => SETS.findIndex(s => s.t === t));
const UPGRADE = [null, 'collection_upgrade_1', 'collection_upgrade_2', 'collection_upgrade_3'];
const have = id => S.coll.have[id] || 0;
const left = s => s.need.filter(([id, n]) => have(id) < n).map(([id, n]) => [id, n - have(id)]);
/** The common item is shared by two sets, so alone it does not start any of them. */
const started = s => s.need.some(([id, n]) => n < BULK && have(id) > 0);
const nameOf = s => `${COLL[s.t].n} ${s.i - FIRST[s.t] + 1}`;
const usedIn = id => SETS.filter(s => s.need.some(([x]) => x === id));
let query = '', last = null;

const item = ([id, n]) => {
  const x = G.items[id], h = have(id), ok = h >= n;
  return `<div class="it ${ok ? 'ok' : h ? 'part' : ''}">${cell(x.i, x.q, `${n > 1 || h > 1 ? `<span class="br">${h}/${n}</span>` : ''}${ok ? ico('Select_Check', 'ck') : ''}`, '', `data-act="add" data-id="${id}" data-tip`)}<span>${hyph(esc(x.n))}</span></div>`;
};
const setHtml = s => {
  const c = COLL[s.t], miss = left(s), done = S.coll.done[s.i] || 0;
  return `<article class="st-c ${miss.length ? '' : 'ok'}" data-set="${s.i}"><div class="sec">${nameOf(s)}<span class="r">${done ? `собрано ${done}` : ''}</span></div><div class="st-b">${s.need.map(item).join('')}
    <div class="it box-i">${cell(c.box, c.q, `<span class="tr">${short(c.v)}</span>`)}${miss.length ? `<span>Не хватает ${miss.length} из ${s.need.length}</span>` : `<button class="btn pri s" data-act="make" data-i="${s.i}">Собрал</button>`}${last?.i === s.i ? '<button class="link" data-act="undo">Вернуть</button>' : ''}</div></div></article>`;
};

export default {
  id: 'coll', n: 'Коллекции', title: 'Коллекции', ico: 'Collections_Big',
  tabs: COLL.map((c, t) => ({ id: String(t), n: c.n, ico: c.ico })),
  keys: () => [['ЛКМ', 'Нашёл, +1'], ['ПКМ', 'Убрать, −1'], ['Shift+ЛКМ', '+10']],
  foot: 'Наборы и предметы из файлов игры, цены скупщика: ROB RUN Wiki',
  mount(root, tab) {
    root.innerHTML = `<div class="co-l"><div class="co-t"><label class="tr-find">${ico('Search')}<input class="inp" type="search" placeholder="Найти предмет во всех коллекциях" aria-label="Найти предмет" value="${esc(query)}"></label><p class="note"></p></div><div class="scroll co-s"></div></div>
      <aside class="co-r"><div class="sec">Ближе всего к сбору</div><div class="scroll co-n"></div><div class="sec">Не продавай</div><div class="scroll co-k"></div></aside>`;
    const list = $('.co-s', root), near = $('.co-n', root), keep = $('.co-k', root), find = $('input', root), note = $('.note', root);
    function draw() {
      const q = query.trim().toLowerCase(), t = +tab, up = UPGRADE[t];
      const show = q ? SETS.filter(s => s.need.some(([id]) => G.items[id].n.toLowerCase().includes(q))) : SETS.filter(s => s.t === t);
      list.innerHTML = show.length ? show.map(setHtml).join('') : '<p class="note">В коллекциях такого предмета нет.</p>';
      note.innerHTML = q ? `Наборов с этим предметом: ${show.length}` : `Ящик за набор стоит <b class="lime">${usd(COLL[t].v)}</b>.${up && !S.tree.open[up] ? ' Эту коллекцию сначала открывают в поставках.' : ''}`;
      const close = SETS.filter(s => started(s)).map(s => [s, left(s)]).sort((a, b) => a[1].length - b[1].length || COLL[b[0].t].v - COLL[a[0].t].v);
      near.innerHTML = close.length ? close.map(([s, m]) => `<button class="nr ${m.length ? '' : 'ok'}" data-act="jump" data-i="${s.i}"><b>${nameOf(s)}<em>${short(COLL[s.t].v)}</em></b><small>${m.length ? 'Найти: ' + m.map(([id, n]) => esc(G.items[id].n) + (n > 1 ? ` ×${n}` : '')).join(', ') : 'Всё есть, можно собирать'}</small></button>`).join('') : '<p class="note">Отмечай находки, и здесь появятся наборы, которым не хватает меньше всего.</p>';
      const mine = Object.keys(S.coll.have).filter(id => G.items[id]);
      keep.innerHTML = mine.length ? mine.map(id => cell(G.items[id].i, G.items[id].q, have(id) > 1 ? `<span class="br">×${have(id)}</span>` : '', '', `data-act="where" data-id="${id}" data-tip`)).join('') : '<p class="note">Всё, что ты отметишь, нужно для наборов. Ящик стоит дороже, чем предметы по отдельности.</p>';
    }
    const jump = i => { query = find.value = ''; const s = SETS[i]; if (s.t !== +tab) { S.coll.look = i; dispatchEvent(new CustomEvent('robrun:go', { detail: { id: 'coll', tab: String(s.t) } })); return; } draw(); const el = list.querySelector(`[data-set="${i}"]`); el?.scrollIntoView({ block: 'nearest' }); el?.classList.add('look'); setTimeout(() => el?.classList.remove('look'), 1000); };
    delegate(root, {
      add: (el, e) => { bump(S.coll.have, el.dataset.id, e.shiftKey ? 10 : 1, 999); save(); },
      make: el => { const s = SETS[+el.dataset.i]; last = { i: s.i, have: { ...S.coll.have }, done: { ...S.coll.done } }; for (const [id, n] of s.need) bump(S.coll.have, id, -n, 999); bump(S.coll.done, s.i, 1); toast('Набор собран', `${nameOf(s)}: ящик на ${usd(COLL[s.t].v)}.`, COLL[s.t].box, COLL[s.t].q, 4000); save(); },
      undo: () => { S.coll.have = last.have; S.coll.done = last.done; last = null; save(); },
      jump: el => jump(+el.dataset.i), where: el => jump(usedIn(el.dataset.id)[0].i),
    });
    root.addEventListener('contextmenu', e => { const c = e.target.closest('[data-act=add],[data-act=where]'); if (c) { e.preventDefault(); bump(S.coll.have, c.dataset.id, -1, 999); save(); } });
    find.addEventListener('input', () => { query = find.value; draw(); });
    tips(root, el => {
      const id = el.dataset.id, x = G.items[id], u = usedIn(id);
      return `<h4 class="qn${x.q}">${esc(x.n)}</h4><dl>${x.s ? `<dt>Скупщик даёт</dt><dd>${usd(x.s)}</dd>` : ''}${u.map(s => `<dt>${nameOf(s)}</dt><dd class="lime">${short(COLL[s.t].v)}</dd>`).join('')}<dt>У тебя</dt><dd>${have(id)}</dd></dl>`;
    });
    draw();
    if (S.coll.look !== undefined) { const i = S.coll.look; delete S.coll.look; jump(i); }
    return onChange(draw);
  },
};

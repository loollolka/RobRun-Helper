// "Бартер": the barman's nine trades; one stock of things for all of them.
import { S, $, save, ico, esc, usd, short, bump, clamp, cell, stepper, delegate, parseMoney, onChange, tips, toast } from './core.js';
import { TRADES, THINGS, CHARGE } from './rules.js';

const have = id => S.have[id] || 0;
const lack = t => t.need.filter(([id, n]) => have(id) < n);
/** What you get may be needed in another trade: the same thing goes back to the stock. */
const back = t => Object.values(THINGS).find(x => x.i === t.get.i && x.q === t.get.q)?.id;
const label = x => `${x.n}${x.x ? `, ${x.x}` : ''}`;
const HOW = {
  usb_full: `Заряжается от компьютеров в закрытых комнатах, нужно ${CHARGE.usb} из ${CHARGE.usb}.`,
  tab_full: `Заряжается, когда вскрываешь сейфы, нужно ${CHARGE.tablet} из ${CHARGE.tablet}.`,
  keys_full: `Заполняется в банковских ячейках, нужно ${CHARGE.keys} из ${CHARGE.keys}.`,
  cam3_full: 'Нужна фиолетовая камера. Заполняется за преступления: 70 очков при известности 3.', evidence: 'Меняются на ID-карту от арсенала полиции.',
  badge1: 'Открывается в поставках за $30 000, потом стоит $8 000 за штуку.', fuse3: 'Открывается в поставках за $150 000.',
  dec1: 'Не продаётся. Три штуки дают бесплатно на первой странице пропуска «Восточный след», он идёт до 04.01.2027.', dec3: 'Не продаётся. Есть на третьей странице пропуска «Восточный след» и в обменах здесь же.', dec4: 'Не продаётся, и где его берут, гайды пока не знают.',
  cash: 'Клик добавляет $10 000. Сумму можно и вписать.',
};
let last = null;          // the last trade made, to take it back

export default {
  id: 'barter', n: 'Бартер', title: 'Бартер', ico: 'ExchangeItem_Big',
  keys: () => [['− +', 'Сколько есть'], ['ЛКМ по предмету', 'Добавить 1'], ['ПКМ', 'Убрать 1']],
  foot: 'У Ленни и у «Подозрительной двери» список один. Списки: ROB RUN Wiki, EtalonGame',
  mount(root) {
    root.innerHTML = '<div class="ba scroll"><div class="sec">Что у меня есть<span class="r">Хватает на <b class="lime"></b></span></div><div class="ba-h"></div><div class="ba-t"></div></div>';
    const stock = $('.ba-h', root), list = $('.ba-t', root), ready = $('.sec .lime', root);
    const things = Object.values(THINGS);
    stock.innerHTML = things.map(x => `<div class="tl" data-id="${x.id}">${cell(x.i, x.q, x.m ? `<span class="tr">${x.m}</span>` : '', '', `data-act="plus" data-id="${x.id}" data-tip`)}<span class="tl-n">${esc(label(x))}</span>${x.id === 'cash' ? '<input class="inp num" inputmode="decimal" aria-label="Наличные">' : stepper('have', x.id, 0, 's')}</div>`).join('');
    const cash = $('.inp', stock);
    function draw() {
      for (const el of stock.children) { const n = have(el.dataset.id); el.querySelector('.cell').classList.toggle('on', n > 0); const o = el.querySelector('output'); if (o) o.textContent = n; }
      if (document.activeElement !== cash) cash.value = usd(have('cash'));
      const ok = TRADES.filter(t => !lack(t).length).length;
      ready.textContent = `${ok} из ${TRADES.length}`;
      list.innerHTML = TRADES.map((t, i) => {
        const miss = lack(t);
        return `<article class="tr-d ${miss.length ? '' : 'ok'}"><div class="td-g">${cell(t.get.i, t.get.q, t.get.m ? `<span class="tr">${t.get.m}</span>` : '')}<div><b class="qn${t.get.q}">${esc(t.get.n)}</b><small>${esc(t.use)}</small></div></div>
          <div class="td-r"><div class="td-n">${t.need.map(([id, n]) => { const x = THINGS[id], h = have(id), m = id === 'cash'; return `<span class="td-i ${h >= n ? 'got' : ''}">${cell(x.i, x.q, `${x.m ? `<span class="tr">${x.m}</span>` : ''}<span class="br">${m ? short(n) : `${Math.min(h, n)}/${n}`}</span>`, '', `data-act="plus" data-id="${id}" data-tip`)}</span>`; }).join('')}</div>
          <footer>${miss.length ? `<span>Не хватает: ${miss.map(([id, n]) => id === 'cash' ? usd(n - have(id)) : `${esc(label(THINGS[id]).toLowerCase().replace('usb', 'USB'))} ×${n - have(id)}`).join(', ')}</span>` : `<button class="btn pri s" data-act="trade" data-i="${i}">Обменял</button>`}${last?.i === i ? '<button class="btn no s" data-act="undo">Вернуть</button>' : ''}</footer></div></article>`;
      }).join('');
    }
    const add = (id, d) => { bump(S.have, id, id === 'cash' ? d * 10000 : d, 1e9); save(); };
    delegate(root, {
      have: el => add(el.closest('.step').dataset.id, +el.dataset.d),
      plus: el => add(el.dataset.id, 1),
      trade: el => {
        const i = +el.dataset.i, t = TRADES[i]; last = { i, have: { ...S.have } };
        for (const [id, n] of t.need) bump(S.have, id, -n, 1e9);
        const b = back(t); if (b) bump(S.have, b, 1);
        toast('Обмен записан', b ? `${t.get.n} теперь в твоих вещах.` : t.use, t.get.i, t.get.q, 4000); save();
      },
      undo: () => { S.have = last.have; last = null; save(); },
    });
    root.addEventListener('contextmenu', e => { const c = e.target.closest('[data-act=plus]'); if (c) { e.preventDefault(); add(c.dataset.id, -1); } });
    cash.addEventListener('input', () => { const v = parseMoney(cash.value || '0'); cash.classList.toggle('bad', v === null); if (v !== null) { if (v) S.have.cash = clamp(v, 0, 1e9); else delete S.have.cash; save(); } });
    cash.addEventListener('focus', () => cash.select()); cash.addEventListener('blur', () => { cash.classList.remove('bad'); draw(); });
    tips(root, el => { const x = THINGS[el.dataset.id]; return `<h4 class="qn${x.q}">${esc(label(x))}</h4>${HOW[x.id] ? `<div class="d">${HOW[x.id]}</div>` : ''}<dl><dt>У тебя</dt><dd>${x.id === 'cash' ? usd(have(x.id)) : have(x.id)}</dd></dl>`; });
    draw();
    return onChange(draw);
  },
};

// "Бартер": the barman's nine trades; one stock of things for all of them.
import { S, $, save, ico, esc, usd, short, bump, clamp, cell, stepper, delegate, parseMoney, onChange, tips, toast } from './core.js';
import { tr, LANG } from './lang.js';
import { TRADES, THINGS, CHARGE } from './rules.js';

const have = id => S.have[id] || 0;
const lack = t => t.need.filter(([id, n]) => have(id) < n);
/** What you get may be needed in another trade: the same thing goes back to the stock. */
const back = t => Object.values(THINGS).find(x => x.i === t.get.i && x.q === t.get.q)?.id;
const label = x => `${x.n}${x.x ? `, ${x.x}` : ''}`;
const HOW = {
  usb_full: tr(`Charges from the computers in locked rooms, it needs ${CHARGE.usb} of ${CHARGE.usb}.`, `Заряжается от компьютеров в закрытых комнатах, нужно ${CHARGE.usb} из ${CHARGE.usb}.`),
  tab_full: tr(`Charges when you crack safes, it needs ${CHARGE.tablet} of ${CHARGE.tablet}.`, `Заряжается, когда вскрываешь сейфы, нужно ${CHARGE.tablet} из ${CHARGE.tablet}.`),
  keys_full: tr(`Fills up at deposit boxes, it needs ${CHARGE.keys} of ${CHARGE.keys}.`, `Заполняется в банковских ячейках, нужно ${CHARGE.keys} из ${CHARGE.keys}.`),
  cam3_full: tr('It has to be the purple camera. Crimes fill it: 70 points at notoriety 3.', 'Нужна фиолетовая камера. Заполняется за преступления: 70 очков при известности 3.'), evidence: tr('Traded for the ID Card of the police armory.', 'Меняются на ID-карту от арсенала полиции.'),
  badge1: tr('Unlocked in Shipments for $30,000, then costs $8,000 each.', 'Открывается в поставках за $30 000, потом стоит $8 000 за штуку.'), fuse3: tr('Unlocked in Shipments for $150,000.', 'Открывается в поставках за $150 000.'),
  dec1: tr('Not for sale. The first page of the Eastern Trail pass gives three for free, it runs until 4 January 2027.', 'Не продаётся. Три штуки дают бесплатно на первой странице пропуска «Восточный след», он идёт до 04.01.2027.'), dec3: tr('Not for sale. Found on the third page of the Eastern Trail pass and in the trades on this page.', 'Не продаётся. Есть на третьей странице пропуска «Восточный след» и в обменах здесь же.'), dec4: tr('Not for sale, and no guide knows yet where to get it.', 'Не продаётся, и где его берут, гайды пока не знают.'),
  cash: tr('A click adds $10,000. You can also type the sum.', 'Клик добавляет $10 000. Сумму можно и вписать.'),
};
let last = null;          // the last trade made, to take it back

export default {
  id: 'barter', n: tr('Barter', 'Бартер'), title: tr('Barter', 'Бартер'), ico: 'ExchangeItem_Big',
  keys: () => [['− +', tr('How many you have', 'Сколько есть')], [tr('LMB on an item', 'ЛКМ по предмету'), tr('Add 1', 'Добавить 1')], [tr('RMB', 'ПКМ'), tr('Remove 1', 'Убрать 1')]],
  foot: tr('Lenny and the Suspicious Door share one list. Lists: ROB RUN Wiki, EtalonGame', 'У Ленни и у «Подозрительной двери» список один. Списки: ROB RUN Wiki, EtalonGame'),
  mount(root) {
    root.innerHTML = `<div class="ba scroll"><div class="sec">${tr('What I have', 'Что у меня есть')}<span class="r">${tr('Enough for', 'Хватает на')} <b class="lime"></b></span></div><div class="ba-h"></div><div class="ba-t"></div></div>`;
    const stock = $('.ba-h', root), list = $('.ba-t', root), ready = $('.sec .lime', root);
    const things = Object.values(THINGS);
    stock.innerHTML = things.map(x => `<div class="tl" data-id="${x.id}">${cell(x.i, x.q, x.m ? `<span class="tr">${x.m}</span>` : '', '', `data-act="plus" data-id="${x.id}" data-tip`)}<span class="tl-n">${esc(label(x))}</span>${x.id === 'cash' ? `<input class="inp num" inputmode="decimal" aria-label="${tr('Cash', 'Наличные')}">` : stepper('have', x.id, 0, 's')}</div>`).join('');
    const cash = $('.inp', stock);
    function draw() {
      for (const el of stock.children) { const n = have(el.dataset.id); el.querySelector('.cell').classList.toggle('on', n > 0); const o = el.querySelector('output'); if (o) o.textContent = n; }
      if (document.activeElement !== cash) cash.value = usd(have('cash'));
      const ok = TRADES.filter(t => !lack(t).length).length;
      ready.textContent = tr(`${ok} of ${TRADES.length}`, `${ok} из ${TRADES.length}`);
      list.innerHTML = TRADES.map((t, i) => {
        const miss = lack(t);
        return `<article class="tr-d ${miss.length ? '' : 'ok'}"><div class="td-g">${cell(t.get.i, t.get.q, t.get.m ? `<span class="tr">${t.get.m}</span>` : '')}<div><b class="qn${t.get.q}">${esc(t.get.n)}</b><small>${esc(t.use)}</small></div></div>
          <div class="td-r"><div class="td-n">${t.need.map(([id, n]) => { const x = THINGS[id], h = have(id), m = id === 'cash'; return `<span class="td-i ${h >= n ? 'got' : ''}">${cell(x.i, x.q, `${x.m ? `<span class="tr">${x.m}</span>` : ''}<span class="br">${m ? short(n) : `${Math.min(h, n)}/${n}`}</span>`, '', `data-act="plus" data-id="${id}" data-tip`)}</span>`; }).join('')}</div>
          <footer>${miss.length ? `<span>${tr('Missing:', 'Не хватает:')} ${miss.map(([id, n]) => id === 'cash' ? usd(n - have(id)) : `${esc(LANG === 'ru' ? label(THINGS[id]).toLowerCase().replace('usb', 'USB') : label(THINGS[id]))} ×${n - have(id)}`).join(', ')}</span>` : `<button class="btn pri s" data-act="trade" data-i="${i}">${tr('Traded', 'Обменял')}</button>`}${last?.i === i ? `<button class="btn no s" data-act="undo">${tr('Undo', 'Вернуть')}</button>` : ''}</footer></div></article>`;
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
        toast(tr('Trade recorded', 'Обмен записан'), b ? tr(`${t.get.n} is now in your stock.`, `${t.get.n} теперь в твоих вещах.`) : t.use, t.get.i, t.get.q, 4000); save();
      },
      undo: () => { S.have = last.have; last = null; save(); },
    });
    root.addEventListener('contextmenu', e => { const c = e.target.closest('[data-act=plus]'); if (c) { e.preventDefault(); add(c.dataset.id, -1); } });
    cash.addEventListener('input', () => { const v = parseMoney(cash.value || '0'); cash.classList.toggle('bad', v === null); if (v !== null) { if (v) S.have.cash = clamp(v, 0, 1e9); else delete S.have.cash; save(); } });
    cash.addEventListener('focus', () => cash.select()); cash.addEventListener('blur', () => { cash.classList.remove('bad'); draw(); });
    tips(root, el => { const x = THINGS[el.dataset.id]; return `<h4 class="qn${x.q}">${esc(label(x))}</h4>${HOW[x.id] ? `<div class="d">${HOW[x.id]}</div>` : ''}<dl><dt>${tr('You have', 'У тебя')}</dt><dd>${x.id === 'cash' ? usd(have(x.id)) : have(x.id)}</dd></dl>`; });
    draw();
    return onChange(draw);
  },
};

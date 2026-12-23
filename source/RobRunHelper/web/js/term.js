// "Срок": the tree, the money, what the years unlock; the verdict stays on the right.
import { G, NODE, S, $, save, ico, esc, usd, years, plural, delegate, cell, clamp, parseMoney, onChange, tips, modal, markDay, resetWorld } from './core.js';
import { sentence } from './calc.js';
import { TATTOOS, PERKS, LENNY, CAP } from './rules.js';
import { mountTree } from './tree.js';

// ---- everything that opens at some number of years: [{y, kind, n, d, icon}]
export const UNLOCKS = [
  ...TATTOOS.map(([y, no, t]) => ({ y, k: 'tat', n: G.tattooTexts[no].n, d: G.tattooTexts[no].d, t })),
  ...PERKS.map(([y, n, d, i]) => ({ y, k: 'perk', n, d, i })),
  ...G.nodes.filter(n => n.j).map(n => ({ y: n.j, k: 'node', n: n.n, d: n.d, i: n.i, q: n.q, id: n.id })),
].sort((a, b) => a.y - b.y || (a.k < b.k ? 1 : -1));
const unlockPic = u => u.k === 'tat' ? (u.t ? `<img class="tat" src="img/tat/tattoo_${u.t}.webp" alt="">` : `<span class="tat no">${ico('Tattoo')}</span>`) : u.k === 'node' ? cell(u.i, u.q) : `<span class="tat no">${ico(u.i)}</span>`;

// ---- verdict
let openLine = null;
function verdict(root) {
  const r = sentence(S, NODE), by = Object.fromEntries(r.lines.map(l => [l.id, l]));
  const row = (id, second) => {
    const l = by[id], on = id === 'lenny' ? S.money.lenny === 1 : l.sum > 0, n = l.n;
    const val = id === 'lenny' ? `+${years(LENNY.years)}` : usd(l.sum);
    const items = openLine === id && l.items.length ? `<div class="v-in">${l.items.map(i => `<div><span>${esc(i.n)}${i.k > 1 ? ` ×${i.k}` : ''}</span><b class="num">${usd(i.sum)}</b></div>`).join('')}</div>` : '';
    return `<button class="v-l ${on ? '' : 'off'} ${openLine === id ? 'exp' : ''}" data-act="line" data-id="${id}" ${l.items.length ? '' : 'tabindex="-1"'}><span>- ${n}</span>${second ? `<i>${on ? 'Доказано' : 'Недостаточно улик'}</i>` : ''}${second && !on ? '' : `<b class="num">${val}</b>`}</button>${items}`;
  };
  const all = Math.min(CAP.all, S.money.total + r.years), opens = UNLOCKS.filter(u => u.y > S.money.total && u.y <= all), next = UNLOCKS.find(u => u.y > all);
  const lim = { server: `Достигнут лимит срока на сервере - ${years(CAP.server)}.`, day: `Достигнут дневной лимит срока - ${years(CAP.day)}.`, all: `Достигнут общий лимит срока - ${years(CAP.all)}.` }[r.limit];
  root.innerHTML = `<div class="paper">
    <header><h2>Судебный приговор</h2><p>Обвиняемый: <input class="v-nick" maxlength="24" placeholder="твой ник" value="${esc(S.nick || '')}" aria-label="Ник"></p><p>Тип приговора: Добровольная сдача</p></header>
    <div class="v-h"><span>Обвинения</span><span>Конфисковано</span></div>
    ${['bank', 'goods', 'estate', 'cars', 'land'].map(i => row(i)).join('')}
    <div class="v-h"><span>Нелегальные операции</span></div>
    ${['links', 'clan', 'lenny'].map(i => row(i, 1)).join('')}
    <div class="v-t"><span>Общая сумма конфискованных средств</span><b class="num">${usd(r.total)}</b></div>
    <div class="v-y"><i class="stamp"></i><div><small>Итоговый срок заключения</small><strong>${years(r.years)}</strong></div></div>
    ${lim ? `<p class="v-lim">${lim}</p>` : `<div class="v-n"><div class="bar" style="--p:${(r.part * 100).toFixed(1)}%"><i></i></div><span>До следующего года не хватает <b class="num">${usd(r.next)}</b></span></div>`}
  </div>
  <div class="v-after"><div class="v-a1"><span>Станет всего<b>${years(all)}</b></span>${r.years ? '<button class="btn s" data-act="jail">Записать приговор</button>' : ''}</div>
    ${opens.length ? `<div class="v-op">${opens.slice(0, 7).map(u => `<span data-tip data-u="${UNLOCKS.indexOf(u)}">${unlockPic(u)}</span>`).join('')}${opens.length > 7 ? `<em>+${opens.length - 7}</em>` : ''}</div><p>Откроется после приговора: ${opens.length} ${plural(opens.length, 'награда', 'награды', 'наград')}.</p>` : ''}
    ${next ? `<p>${opens.length ? 'Потом' : 'Следующее'}: <b>${esc(next.n)}</b> на ${next.y} ${next.k === 'tat' ? '(тату)' : ''}, ещё ${years(next.y - all)}.</p>` : ''}
    <p class="v-warn">Не сдавайся под рейд-блоком: базу заберут, но в срок не засчитают.</p></div>`;
}

// ---- money, Lenny's debt and the years already served
// the slider is not even: small sums need fine steps, big ones do not
const MAX = 2e7, toPos = v => Math.pow(clamp(v, 0, MAX) / MAX, 1 / 2.6) * 1000;
const fromPos = p => { const v = Math.pow(p / 1000, 2.6) * MAX, st = v < 1e5 ? 5e3 : v < 1e6 ? 1e4 : v < 5e6 ? 5e4 : 1e5; return Math.round(v / st) * st; };
const moneyRow = (key, name, hint, icon) => `<div class="mr" data-key="${key}">${ico(icon, 'big')}<div class="mr-n"><b>${name}</b><small>${hint}</small></div>
  <input type="range" min="0" max="1000" step="1" aria-label="${name}"><input class="inp num" inputmode="decimal" aria-label="${name}, сумма">
  <span class="mr-b">${[['+100 тыс', 1e5], ['+500 тыс', 5e5], ['+1 млн', 1e6]].map(([t, v]) => `<button class="btn no s" data-act="add" data-v="${v}">${t}</button>`).join('')}<button class="ib" data-act="zero" aria-label="Обнулить">${ico('Icon_Cancel')}</button></span></div>`;
const OWE = [['Ещё должен', 'Переведи $1 000 000 со счета: это +10 лет сверх лимита и образ «Новая глава». Так можно один раз за аккаунт.'],
  ['Отдал сейчас', 'К этому приговору добавлено +10 лет, они идут сверх лимита в 40.'], ['Отдал раньше', 'Долг закрыт. Второй раз Ленни ничего не даёт, даже после конфискации.']];
const YEARS = [['total', 'Уже отсидел всего', 'От этого зависит, что откроется', CAP.all], ['srv', 'Из них на этом сервере', `До конфискации засчитают не больше ${CAP.server}`, CAP.server],
  ['today', 'Из них сегодня', `В сутки засчитают не больше ${CAP.day}`, CAP.day], ['off', 'Скидка за добровольную сдачу', 'Впиши, если игра её показала', CAP.server]];

function mountMoney(root) {
  root.innerHTML = `<div class="scroll mn">
    <div class="sec">Деньги и имущество</div>
    <div class="box mn-m">${moneyRow('bank', 'Банковский счет', 'Чистые деньги', 'MoneyCard')}${moneyRow('cash', 'Наличные', 'В сумке, в сейфах и на столе для отмывки', 'Icon_MoneyCash')}${moneyRow('clan', 'Взносы в клан', 'Что вложил в клан', 'Clan')}${moneyRow('other', 'Другое имущество', 'Чего нет в поставках, по цене скупщика. Особняк $600 000', 'Icon_Inventory')}</div>
    <div class="mn-2"><div class="mn-s"><div class="sec">Долг Ленни</div><div class="box ln"><img src="img/bg/lenny.webp" alt=""><div><div class="ln-b" role="group">${OWE.map(([n], i) => `<button data-act="owe" data-i="${i}">${n}</button>`).join('')}</div><p></p></div></div></div>
      <div class="mn-s"><div class="sec">Годы заключения</div><div class="box yr">${YEARS.map(([k, n, d]) => `<div><b>${n}</b><small>${d}</small></div><span class="step" data-key="${k}"><button data-act="yr" data-d="-1" aria-label="Меньше">−</button><input inputmode="numeric" aria-label="${n}, лет"><button data-act="yr" data-d="1" aria-label="Больше">+</button></span>`).join('')}</div></div></div></div>`;
  const draw = skip => {
    for (const r of root.querySelectorAll('.mr')) {
      const v = S.money[r.dataset.key], [a, b] = r.querySelectorAll('input');
      if (a !== skip) a.value = toPos(v);
      a.style.setProperty('--p', toPos(v) / 10 + '%');
      if (b !== skip) b.value = usd(v);
    }
    for (const r of root.querySelectorAll('.yr .step')) { const i = r.querySelector('input'); if (i !== skip) i.value = S.money[r.dataset.key]; }
    root.querySelectorAll('[data-act=owe]').forEach((b, i) => b.setAttribute('aria-pressed', i === S.money.lenny));
    $('.ln p', root).textContent = OWE[S.money.lenny][1];
  };
  const setY = (k, v, skip) => { S.money[k] = clamp(Math.round(v) || 0, 0, YEARS.find(y => y[0] === k)[3]); if (k === 'today') markDay(); save(); draw(skip); };
  delegate(root, {
    add: el => { const k = el.closest('.mr').dataset.key; S.money[k] = clamp(S.money[k] + +el.dataset.v, 0, 1e9); save(); draw(); },
    zero: el => { S.money[el.closest('.mr').dataset.key] = 0; save(); draw(); },
    yr: el => { const k = el.closest('.step').dataset.key; setY(k, S.money[k] + +el.dataset.d); },
    owe: el => { S.money.lenny = +el.dataset.i; save(); draw(); },
  });
  root.addEventListener('input', e => {
    const m = e.target.closest('.mr'), y = e.target.closest('.yr .step');
    if (y) return setY(y.dataset.key, +e.target.value.replace(/\D/g, ''), e.target);
    if (!m) return;
    const v = e.target.type === 'range' ? fromPos(+e.target.value) : parseMoney(e.target.value || '0');
    if (v === null) { e.target.classList.add('bad'); return; }
    e.target.classList.remove('bad'); S.money[m.dataset.key] = clamp(v, 0, 1e9); save(); draw(e.target);
  });
  root.addEventListener('focusin', e => { if (e.target.matches('.mr .inp, .yr input')) e.target.select(); });
  root.addEventListener('focusout', () => draw());
  draw();
}

// ---- what the years unlock
function mountUnlocks(root) {
  root.innerHTML = `<div class="un"><div class="box un-t"><div class="un-y"><small>Уже отсидел</small><span class="step"><button data-act="y" data-d="-1">−</button><input inputmode="numeric" aria-label="Всего лет"><button data-act="y" data-d="1">+</button></span></div>
    <input type="range" min="0" max="1200" aria-label="Всего лет"><p class="un-n"></p></div><div class="scroll un-l"></div></div>`;
  const list = $('.un-l', root), inp = $('.un-y input', root), rng = $('input[type=range]', root), note = $('.un-n', root);
  const groups = [...new Set(UNLOCKS.map(u => u.y))].map(y => [y, UNLOCKS.filter(u => u.y === y)]);
  function paint(first) {
    const have = S.money.total, after = Math.min(CAP.all, have + sentence(S, NODE).years), next = groups.find(([y]) => y > have);
    if (document.activeElement !== inp) inp.value = have;
    rng.value = have; rng.style.setProperty('--p', have / 12 + '%');
    note.innerHTML = next ? `До следующей награды <b class="lime">${years(next[0] - have)}</b>: ${next[1].map(u => esc(u.n)).join(', ')} (${next[0]}). ${after > have ? `Этот приговор доведёт до <b class="tgt">${after}</b>.` : ''}` : 'Открыто всё, что даётся за срок.';
    list.innerHTML = groups.map(([y, us]) => {
      const st = y <= have ? 'got' : y <= after ? 'soon' : y === next?.[0] ? 'next' : '';
      return `<div class="un-g ${st}"><span class="un-b">${y}</span><i></i><div class="un-c">${us.map(u => `<div class="un-i">${unlockPic(u)}<div><b class="${u.k === 'node' ? 'qn' + u.q : ''}">${esc(u.n)}</b><small>${u.k === 'tat' ? 'Татуировка. ' : u.k === 'node' ? 'Поставки. ' : ''}${esc(u.d || '')}</small></div></div>`).join('')}</div>
        <span class="un-s">${st === 'got' ? ico('Select_Check') + 'открыто' : st === 'soon' ? 'после приговора' : `ещё ${years(y - have)}`}</span></div>`;
    }).join('');
    if (first && next) { const g = list.querySelector('.un-g:not(.got)'); if (g) list.scrollTop = g.offsetTop - list.offsetTop - 90; }
  }
  const set = v => { S.money.total = clamp(Math.round(v) || 0, 0, CAP.all); save(); };
  delegate(root, { y: el => set(S.money.total + +el.dataset.d) });
  inp.addEventListener('input', () => set(+inp.value.replace(/\D/g, ''))); rng.addEventListener('input', () => set(+rng.value));
  paint(true);
  return paint;
}

export default {
  id: 'term', n: 'Срок', title: 'Срок заключения', ico: 'Term_Imprisonment',
  tabs: [{ id: 'tree', n: 'Поставки', ico: 'Cargo' }, { id: 'money', n: 'Деньги', ico: 'Icon_Money' }, { id: 'unlock', n: 'Что открывается', ico: 'Lock' }],
  keys: tab => tab === 'tree' ? [['ЛКМ', 'Открыл'], ['ПКМ', 'Купил +1'], ['Shift+ПКМ', 'Купил −1'], ['Колесо', 'Масштаб'], ['Тяни', 'Двигать']] : tab === 'money' ? [['1,5 млн', 'Можно писать так']] : [],
  foot: '$500 000 дают 1 год. Вещи идут по цене скупщика, 40% от магазина. Числа: robruncalc, wikily',
  mount(root, tab) {
    root.innerHTML = '<div class="tm-l"></div><aside class="doc scroll"></aside>';
    const left = $('.tm-l', root), doc = $('.doc', root);
    let tree = null, paint = null;
    if (tab === 'tree') tree = mountTree(left); else if (tab === 'money') mountMoney(left); else paint = mountUnlocks(left);
    const draw = () => { if (doc.contains(document.activeElement) && document.activeElement.matches('.v-nick')) return; verdict(doc); };
    delegate(doc, {
      line: el => { openLine = openLine === el.dataset.id ? null : el.dataset.id; draw(); },
      jail: () => {
        const { years: y, extra } = sentence(S, NODE);
        modal('Записать приговор', `<p>К отсиженным годам добавится <b class="lime">${years(y)}</b>, всего станет ${years(S.money.total + y)}.</p><label class="chk"><input type="checkbox" checked>Обнулить поставки, деньги и верстаки: их конфисковали</label><div class="row"><button class="btn pri" data-act="ok">Записать</button><button class="btn no" data-act="close">Отмена</button></div>`, {
          ok: (el, e, close, m) => { const own = Math.max(0, y - extra); S.money.total += y; S.money.today += own; S.money.srv += own; if (extra) S.money.lenny = 2; markDay(); if (m.querySelector('input').checked) resetWorld(); close(); save(); },
        });
      },
    });
    doc.addEventListener('input', e => { if (e.target.matches('.v-nick')) { S.nick = e.target.value; save(); } });
    tips(doc, el => { const u = UNLOCKS[el.dataset.u]; return u && `<h4>${esc(u.n)}</h4><div class="muted">${years(u.y)}${u.k === 'tat' ? ', татуировка' : u.k === 'node' ? ', поставки' : ''}</div>${u.d ? `<div class="d">${esc(u.d)}</div>` : ''}`; });
    const un = onChange(() => { draw(); tree?.paint(); paint?.(); });
    draw();
    return () => { un(); tree?.stop(); };
  },
};

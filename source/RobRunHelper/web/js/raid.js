// "Рейд": how many decoders the panels take, how long it is and what it costs.
import { S, $, save, ico, esc, hyph, short, hms, cell, stepper, clamp, delegate, onChange, plural, many } from './core.js';
import { tr } from './lang.js';
import { TARGETS, FUSES, DECODERS, RAID } from './rules.js';
import { raid } from './calc.js';

const slots = p => TARGETS.find(t => t.id === p.t).slots, used = p => p.f.reduce((a, n) => a + n, 0);
const dec = (n, i) => cell(DECODERS[i].i, DECODERS[i].q, `<span class="tr">${DECODERS[i].v}</span><span class="br">×${n}</span>`);

export default {
  id: 'raid', n: tr('Raid', 'Рейд'), title: tr('Raid calculator', 'Расчёт рейда'), ico: 'Breached',
  keys: () => [[tr('LMB', 'ЛКМ'), tr('Add a building', 'Добавить постройку')], ['− +', tr('Fuses and decoders', 'Предохранители и декодеры')]],
  foot: tr(`Placing a decoder takes ${RAID.sec} seconds. Numbers come from players: wikily, ROB RUN Wiki`, `Декодер ставится ${RAID.sec} секунд. Числа собрали игроки: wikily, ROB RUN Wiki`),
  mount(root) {
    root.innerHTML = `<div class="ra scroll"><div class="sec">${tr('What to breach', 'Что взламываем')}<span class="r">${tr('Click a building to add it', 'Нажми на постройку, чтобы добавить её')}</span></div><div class="ra-t">${TARGETS.map(t => `<button class="tl" data-act="add" data-id="${t.id}">${cell(t.i, t.q, `<span class="tr">${t.base}</span>`)}<span class="tl-n">${hyph(esc(t.n))}</span></button>`).join('')}</div>
      <div class="ra-p"></div></div><aside class="ra-r scroll"></aside>`;
    const plan = $('.ra-p', root), side = $('.ra-r', root);
    function draw() {
      const r = raid(S.raid.plan, S.raid.own), any = S.raid.own.some(Boolean);
      plan.innerHTML = r.rows.length ? `<div class="sec">${tr('Plan', 'План')}<span class="r"><button class="link" data-act="clear">${tr('Clear', 'Очистить')}</button></span></div>` + r.rows.map(({ p, t, def, use }, i) => `<article class="rp box" data-i="${i}">${cell(t.i, t.q)}<div class="rp-n"><b>${esc(t.n)}</b><small>${tr(`Own defense ${t.base}${t.slots ? `, fuses ${used(p)} of ${t.slots}` : ''}`, `Своя защита ${t.base}${t.slots ? `, предохранителей ${used(p)} из ${t.slots}` : ''}`)}</small><label class="chk"><input type="checkbox" data-in="b" ${p.b ? 'checked' : ''}>${tr(`Bunker, +${RAID.bunker}`, `Бункер, +${RAID.bunker}`)}</label></div>
        <div class="rp-f">${t.slots ? FUSES.map((f, k) => `<div>${cell(f.i, f.q, `<span class="tr">+${f.v}</span>`, p.f[k] ? 'on' : '')}${stepper('fuse', k, p.f[k], 's')}</div>`).join('') : `<p class="note">${tr('The gate has no fuses.', 'Предохранителей у ворот нет.')}</p>`}</div>
        <div class="rp-d"><small>${tr('Defense', 'Защита')}</small><strong>${def}</strong></div><div class="rp-u">${use ? use.map((n, k) => n ? dec(n, k) : '').join('') : any ? `<span class="redt">${tr('Not enough', 'Не хватит')}</span>` : ''}</div><button class="ib" data-act="del" aria-label="${tr('Remove', 'Убрать')}">${ico('Icon_Cancel')}</button></article>`).join('')
        : `<p class="note ra-e">${tr('Pick a building above. Its panel in the game shows the defense level, you add the fuses here.', 'Выбери сверху постройку. Уровень защиты виден на её щитке, предохранители добавишь здесь.')}</p>`;
      const cheap = Math.min(...r.single.map(x => x.cost));
      side.innerHTML = `<div class="sec">${tr('My decoders', 'Мои декодеры')}</div><div class="box ra-o">${DECODERS.map((d, i) => `<div>${cell(d.i, d.q, `<span class="tr">${d.v}</span>`, S.raid.own[i] ? 'on' : '')}${stepper('own', i, S.raid.own[i], 's')}</div>`).join('')}</div>
        ${r.rows.length ? `<div class="sec">${tr('Total', 'Итог')}</div><div class="box ra-s"><div><small>${tr('Total defense', 'Вся защита')}</small><b>${r.total}</b></div>${any && r.ok ? `<div><small>${tr('Breach time', 'Время взлома')}</small><b>${hms(r.sec)}</b></div><p class="lime">${tr('Your decoders are enough.', 'Твоих декодеров хватит.')}</p><div class="ra-u">${r.used.map((n, i) => n ? dec(n, i) : '').join('')}</div>` : any ? `<p class="redt">${tr(`Breach missing: ${Math.ceil(r.short)}.`, `Не хватает взлома: ${Math.ceil(r.short)}.`)}</p>` : `<p class="muted">${tr('Enter your decoders to see if they are enough.', 'Впиши свои декодеры, и увидишь, хватит ли их.')}</p>`}</div>
        <div class="sec">${tr('With one kind only', 'Если ставить одни')}</div>${r.single.map((x, i) => `<div class="box ra-b">${cell(DECODERS[i].i, DECODERS[i].q, `<span class="tr">${DECODERS[i].v}</span>`)}<div><b>${tr(`${many(x.n, 'decoder', 'decoders')}`, `${x.n} ${plural(x.n, 'декодер', 'декодера', 'декодеров')}`)}</b><small>${tr(`Breach ${hms(x.sec)}`, `Взлом ${hms(x.sec)}`)}</small></div><strong class="${x.cost === cheap ? 'lime' : ''}"><small>${tr('at the fence', 'у скупщика')}</small>${short(x.cost)}</strong></div>`).join('')}` : ''}
        <p class="note">${tr(`Decoders are not for sale: breach 1 and 3 come from the Eastern Trail pass, Lenny also trades breach 3. After a breach the base is under a raid block for ${RAID.block} minutes. Every building is breached on its own, spare breach does not carry over to the next one.`, `Декодеры не продаются: взлом 1 и 3 дают в пропуске «Восточный след», взлом 3 ещё меняет Ленни. После взлома база ${RAID.block} минут под рейд-блоком. Каждую постройку взламывают отдельно, лишний взлом на соседнюю не переходит.`)}</p>`;
    }
    const row = el => S.raid.plan[+el.closest('.rp').dataset.i];
    delegate(root, {
      add: el => { S.raid.plan.push({ t: el.dataset.id, f: [0, 0, 0, 0], b: false }); save(); },
      del: el => { S.raid.plan.splice(+el.closest('.rp').dataset.i, 1); save(); }, clear: () => { S.raid.plan = []; save(); },
      fuse: el => { const p = row(el), k = +el.closest('.step').dataset.id; p.f[k] = clamp(p.f[k] + +el.dataset.d, 0, p.f[k] + slots(p) - used(p)); save(); },
      own: el => { const k = +el.closest('.step').dataset.id; S.raid.own[k] = clamp(S.raid.own[k] + +el.dataset.d, 0, 999); save(); },
    });
    root.addEventListener('change', e => { if (e.target.dataset.in === 'b') { row(e.target).b = e.target.checked; save(); } });
    draw();
    return onChange(draw);
  },
};

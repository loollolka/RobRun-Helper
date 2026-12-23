// "Таймеры": workbenches like in the game. Cargo and mods are put into cells, mods change the time at once.
import { S, $, save, img, ico, esc, usd, short, hms, when, parseTime, parseMoney, cell, delegate, tips, toast, modal, onChange, clamp, many, num } from './core.js';
import { tr } from './lang.js';
import { BENCH, WASH, FAME } from './rules.js';
import { cellAt, cellCount, speed, baseOf, settle, washAt, washBonus, growIncome } from './calc.js';
import { running, ring, benchNo } from './alarms.js';

const HOMES = Object.values(WASH.homes), GRADES = [tr('Small', 'Малый'), tr('Medium', 'Средний'), tr('Large', 'Большой')];
const kindOf = (type, id) => BENCH[type].kinds.find(k => k.id === id), modOf = (type, id) => BENCH[type].mods.find(m => m.id === id);
const slotsOf = b => BENCH[b.type].cash ? Array(HOMES[b.grade || 0].slots).fill(BENCH.wash.mods.map(m => m.id)) : BENCH[b.type].slots;
const pct = x => `+${num(Math.round(x * 1000) / 10)}%`;
const gain = m => m.add ? pct(m.add) : m.cells ? tr(`+${many(m.cells, 'slot', 'slots')}`, `+${m.cells} яч.`) : m.t;
const bench = id => S.bench.list.find(b => b.id === id);
const own = () => S.bench.time;

function make(type, src) {
  const b = { id: 'b' + ++S.bench.seq, type, grade: src?.grade || 0, cells: [], mods: src ? [...src.mods] : [], sum: src?.all || src?.sum || 0, at: 0, all: 0, clan: S.bench.clan };
  b.mods = slotsOf(b).map((_, i) => b.mods[i] ?? null);
  b.cells = Array.from({ length: cellCount(b) }, (_, i) => src?.cells[i] ? { k: src.cells[i].k, d: 0, at: 0 } : null);
  return b;
}
/** Anything that changes the speed or the number of cells goes through here: running timers keep their progress. */
function change(b, f) {
  const old = JSON.stringify(b);
  settle(b, own(), Date.now()); f();
  if (!BENCH[b.type].cash) {
    const n = cellCount(b);
    if (b.cells.slice(n).some(c => c?.at)) { Object.assign(b, JSON.parse(old)); toast(tr('The slot is still busy', 'Ячейка ещё занята'), tr('Take the cargo out of the extra slot first.', 'Сначала забери груз из лишней ячейки.'), '', 1, 5000); return false; }
    b.cells = Array.from({ length: n }, (_, i) => b.cells[i] || null);
  } else b.mods = slotsOf(b).map((_, i) => b.mods[i] ?? null);
  return true;
}
function putMod(b, i, id) {
  if (id && !slotsOf(b)[i].includes(id)) { toast(tr('It does not fit here', 'Сюда не встанет'), tr(`This slot takes: ${slotsOf(b)[i].map(x => modOf(b.type, x).n).join(', ')}.`, `В эту ячейку подходит: ${slotsOf(b)[i].map(x => modOf(b.type, x).n).join(', ')}.`), '', 1, 5000); return; }
  change(b, () => { if (id && !BENCH[b.type].cash) b.mods = b.mods.map(m => m === id ? null : m); b.mods[i] = id; });
}
const start = (b, now) => { if (BENCH[b.type].cash) { if (b.sum > 0 && !b.at) { b.at = now; b.all = b.sum; } } else for (const c of b.cells) if (c && !c.at) { c.at = now; c.d = 0; } };
const collect = (b, now) => { if (BENCH[b.type].cash) { b.sum = b.all || b.sum; b.at = 0; b.all = 0; } else for (const c of b.cells) if (c?.at && cellAt(b, c, own(), now).ready) { c.at = 0; c.d = 0; } };
/** Stops the timers of a bench (or of one cell). The cargo stays in its cell, the toast can bring the timers back. */
function halt(b, i) {
  const now = Date.now(), cash = BENCH[b.type].cash, old = { cells: structuredClone(b.cells), sum: b.sum, at: b.at, all: b.all }, no = `${BENCH[b.type].n} ${benchNo(b)}`;
  if (cash) { const left = washAt(b, now).money; b.sum = left; b.at = 0; b.all = 0; }
  else for (const [k, c] of b.cells.entries()) if (c?.at && (i === undefined ? cellAt(b, c, own(), now).run : k === i)) { c.at = 0; c.d = 0; }
  save();
  toast(tr('Stopped', 'Остановлено'), cash ? tr(`${no}. Left to launder: ${usd(b.sum)}`, `${no}. Осталось отмыть ${usd(b.sum)}`) : no, '', 1, 9000, [tr('Undo', 'Вернуть'), () => { const x = bench(b.id); if (!x) return; Object.assign(x, old); save(); }]);
}
const count = (b, now) => { const n = { idle: 0, run: 0, ready: 0 }; for (const c of b.cells) if (c) { const s = cellAt(b, c, own(), now); n[s.ready ? 'ready' : s.run ? 'run' : 'idle']++; } return n; };

const picked = {};                 // the cargo chosen in the palette, by bench type
let pickedMod = null;

// ---- html
const slotHtml = (b, i, now) => {
  const c = b.cells[i];
  if (!c) return `<button class="cell empty slot" data-act="slot" data-drop="kind" data-i="${i}" aria-label="${tr('Empty slot', 'Пустая ячейка')}"></button>`;
  const k = kindOf(b.type, c.k), s = cellAt(b, c, own(), now), st = s.ready ? 'ready' : s.run ? 'run' : 'idle';
  return `<button class="cell q${k.q} slot ${st}" data-act="slot" data-drop="kind" ${c.at ? '' : `data-drag="kind" data-id="${k.id}"`} data-tip data-i="${i}" style="--p:${(clamp(s.p, 0, 1) * 100).toFixed(1)}%" aria-label="${esc(k.n)}">${img(s.ready ? k.ripe || k.i : k.i)}<span class="sl-t num">${s.ready ? tr('ready', 'готово') : hms(s.left)}</span></button>`;
};
const modHtml = (b, ids, i) => {
  const m = modOf(b.type, b.mods[i]);
  return m ? `<button class="cell q${m.q} md" data-act="mod" data-drop="mod" data-drag="mod" data-id="${m.id}" data-tip data-i="${i}" aria-label="${esc(m.n)}">${img(m.i)}<span class="sl-t">${gain(m)}</span></button>`
    : `<button class="cell md off" data-act="mod" data-drop="mod" data-tip data-i="${i}" aria-label="${tr('Mod slot', 'Ячейка для мода')}">${img(modOf(b.type, ids[0]).i)}${ico('Plus_Stroke')}</button>`;
};
const seg = (list, on) => `<div class="seg" role="group">${list.map((t, i) => `<button data-act="grade" data-g="${i}" aria-pressed="${i === on}">${t}</button>`).join('')}</div>`;
function benchHtml(b, now) {
  const t = BENCH[b.type], head = `<div class="sec">${ico(t.ico)}${esc(t.short || tr('Workbench', 'Верстак'))} ${benchNo(b)}<span class="r"><button class="ib" data-act="copy" title="${tr('Copy together with the mods', 'Копировать вместе с модами')}" aria-label="${tr('Copy', 'Копировать')}">${ico('Copy')}</button><button class="ib" data-act="del" title="${tr('Remove', 'Убрать')}" aria-label="${tr('Remove', 'Убрать')}">${ico('Icon_Cancel')}</button></span></div>`;
  const mods = `<div class="bn-m"><small>${tr('Mods', 'Моды')}${t.cash ? `<b>${pct(washBonus(b))}</b>` : ''}</small><div>${slotsOf(b).map((ids, i) => modHtml(b, ids, i)).join('')}</div></div>`;
  if (t.cash) {
    const s = washAt(b, now), run = b.at > 0;
    return `<article class="bn cash ${run ? s.ready ? 'done' : 'on' : ''}" data-id="${b.id}">${head}<div class="bn-b">${seg(HOMES.map(h => h.n), b.grade || 0)}
      ${run ? `<div class="ws"><small>${s.ready ? tr('Laundered', 'Отмыто') : tr('Left to launder', 'Осталось отмыть')}</small><b class="num" data-t="money">${usd(s.ready ? b.all : s.money)}</b></div>`
        : `<div class="ws-in"><input class="inp num" data-in="sum" inputmode="decimal" value="${b.sum ? usd(b.sum) : ''}" placeholder="${tr('How much, for example 1.5M', 'Сколько отмыть, например 1,5 млн')}" aria-label="${tr('How much to launder', 'Сколько отмыть')}"><button class="btn no s" data-act="more" data-v="100000">${tr('+$100K', '+100 тыс')}</button><button class="btn no s" data-act="more" data-v="1000000">${tr('+$1M', '+1 млн')}</button></div>`}
      ${mods}
      <div class="ws-t"><strong class="num" data-t="left">${s.ready ? tr('Ready', 'Готово') : hms(s.left)}</strong><small data-t="end">${endText(b, s, now)}</small></div><div class="bar" style="--p:${(s.p * 100).toFixed(1)}%"><i></i></div></div>
      <footer>${run ? s.ready ? `<button class="btn pri" data-act="collect">${tr('Collected', 'Забрал')}</button>` : `<button class="btn bad" data-act="stop">${tr('Stop', 'Остановить')}</button>` : `<button class="btn pri" data-act="start" ${b.sum ? '' : 'disabled'}>${tr('Start', 'Запустить')}</button>`}</footer></article>`;
  }
  const n = count(b, now), sp = speed(b) - 1, first = b.cells.find(Boolean), kind = first ? first.k : picked[b.type] || t.kinds[0].id, cyc = baseOf(b, kind, own()) / speed(b) + (t.after || 0);
  const btn = (n.ready ? `<button class="btn pri" data-act="again">${tr('Collected, start again', 'Собрал, запустить снова')}</button><button class="btn no" data-act="collect">${tr('Collected', 'Собрал')}</button>`
    : n.idle ? `<button class="btn pri" data-act="start">${tr('Start', 'Запустить')}${n.run ? tr(` ${n.idle} more`, ` ещё ${n.idle}`) : ''}</button>` : n.run ? '' : `<button class="btn no" data-act="fill">${tr('Fill', 'Заполнить')}</button>`) + (n.run ? `<button class="btn bad" data-act="stop">${tr('Stop', 'Остановить')}</button>` : '');
  return `<article class="bn ${n.ready ? 'done' : n.run ? 'on' : ''}" data-id="${b.id}">${head}<div class="bn-b">${t.grades ? seg(GRADES, b.grade || 0) : ''}
    <div class="bn-c" style="--n:${b.cells.length > 6 ? 4 : b.cells.length > 4 ? 3 : b.cells.length}">${b.cells.map((_, i) => slotHtml(b, i, now)).join('')}</div>${mods}
    <p class="bn-i">${t.what} <b class="${sp ? 'lime' : ''}">${pct(sp)}</b><span>${tr('Cycle', 'Цикл')} <b class="num">${hms(cyc)}</b></span>${b.type === 'grow' ? `<span><b class="num">${short(growIncome([b], own(), S.bench).perHour)}</b> ${tr('per hour', 'в час')}</span>` : t.parts ? `<span>${tr(`Gives <b>${t.parts[b.grade || 0]}</b>`, `Выйдет <b>${t.parts[b.grade || 0]} шт.</b>`)}</span>` : ''}</p></div><footer>${btn}</footer></article>`;
}
const endText = (b, s, now) => s.ready ? when(s.end) : b.at ? tr(`ready ${when(s.end)}`, `готово ${when(s.end)}`) : b.sum ? tr(`will be ready ${when(now + s.need * 1000)}`, `будет готово ${when(now + s.need * 1000)}`) : tr('enter the sum', 'впиши сумму');

const palette = type => {
  const t = BENCH[type], mods = `<div class="pl-g"><small>${t.cash ? tr('Counters. Drag one into a slot', 'Счетчики. Перетащи в ячейку') : tr('Mods', 'Моды')}</small><div>${t.mods.map(modTile).join('')}</div></div>`;
  if (t.cash) return `<div class="box pal">${mods}</div>`;
  return `<div class="box pal ${t.kinds.length > 6 ? 'many' : ''}"><div class="pl-g"><small>${tr('Cargo. Drag it into a slot, or pick it and click the slot', 'Груз. Перетащи в ячейку или выбери и нажми на неё')}</small><div>${t.kinds.map(k => `<div class="pt ${picked[type] === k.id ? 'on' : ''}"><button class="cell q${k.q}" data-act="pick" data-drag="kind" data-id="${k.id}" data-tip aria-label="${esc(k.n)}">${img(k.i)}${k.bag ? `<span class="tr">${short(k.bag)}</span>` : ''}</button><button class="pt-t num" data-act="time" data-id="${k.id}" title="${tr('Enter your own time', 'Вписать своё время')}">${ico('Icon_Watch')}${hms(baseOf({ type, grade: 0 }, k.id, own()))}</button></div>`).join('')}</div></div>${mods}</div>`;
};
const modTile = m => `<div class="pt ${pickedMod === m.id ? 'on' : ''}"><button class="cell q${m.q}" data-act="pickmod" data-drag="mod" data-id="${m.id}" data-tip aria-label="${esc(m.n)}">${img(m.i)}</button><span class="pt-t">${gain(m)}</span></div>`;

function mount(root, type) {
  const t = BENCH[type];
  picked[type] ||= t.kinds?.[0].id; pickedMod = null;
  if (!S.bench.list.some(b => b.type === type)) S.bench.list.push(make(type));
  root.innerHTML = `<div class="tm-p scroll"></div><div class="tim scroll"><div class="tm-s ${type === 'grow' ? 'four' : ''}"></div><div class="bns"></div></div>
    <aside class="tm-r"><div class="sec">${tr('Running now', 'Идут сейчас')}</div><div class="rns scroll"></div>
      <div class="sec">${tr('Alarm', 'Сигнал')}</div><div class="box snd"><label class="chk"><input type="checkbox" data-s="on" ${S.sound.on ? 'checked' : ''}>${tr('Sound', 'Звук')}</label><button class="btn no s" data-act="test">${ico('SoundAlarm')}${tr('Test', 'Проверить')}</button>
      <input type="range" min="0" max="100" data-s="vol" aria-label="${tr('Volume', 'Громкость')}" value="${S.sound.vol * 100}" style="--p:${S.sound.vol * 100}%"><label class="chk"><input type="checkbox" data-s="note" ${S.sound.note ? 'checked' : ''}>${tr('Windows notification', 'Уведомление Windows')}</label></div></aside>`;
  const stats = $('.tm-s', root), pal = $('.tm-p', root), list = $('.bns', root), side = $('.rns', root);
  let quiet = false;

  function draw() {
    if (quiet) return;
    const now = Date.now(), mine = S.bench.list.filter(b => b.type === type);
    if (type === 'grow') {
      const g = growIncome(mine, own(), S.bench);
      stats.innerHTML = [[tr('Income per hour', 'Доход в час'), usd(g.perHour)], [tr('Bags per hour', 'Пакетов/час'), num(Math.round(g.bagHour * 10) / 10)], [tr('Whole harvest', 'Весь урожай'), usd(g.crop)], [tr('Bushes', 'Кустов'), `${g.planted}/${g.cells}`]].map(([n, v]) => `<div class="box st"><small>${n}</small><b class="num">${v}</b></div>`).join('') +
        `<div class="box st-o"><label class="chk"><input type="checkbox" data-in="bags" ${S.bench.bags ? 'checked' : ''}><span>${tr('Home in the Reservoir settlement', 'Дом в поселении «Водохранилище»')}<small>${tr('50% chance of 1–2 extra bags per bush', '50% шанс на 1–2 лишних пакета с куста')}</small></span></label>
        <label>${tr('Notoriety ', 'Известность ')}<select class="inp" data-in="fame">${FAME.map((f, i) => `<option value="${i}" ${S.bench.fame === i ? 'selected' : ''}>${i + 1} · ${pct(f)}</option>`).join('')}</select></label></div>`;
    } else if (t.cash) {
      if (!stats.contains(document.activeElement)) stats.innerHTML = `<p class="note">${t.note}</p><label class="box st-c1">${tr('Clan bonus, %', 'Бонус клана, %')}<input class="inp num" data-in="clan" inputmode="decimal" value="${S.bench.clan || ''}" placeholder="0"></label>`;
    } else stats.innerHTML = `<p class="note">${t.note}</p>`;
    pal.innerHTML = palette(type);
    const idle = mine.reduce((a, b) => a + (t.cash ? +(b.sum > 0 && !b.at) : count(b, now).idle), 0);
    list.innerHTML = mine.map(b => benchHtml(b, now)).join('') + `<div class="bn-add"><button class="add" data-act="add">${ico('Plus_Stroke')}${tr(`Add a ${t.short === 'Table' ? 'table' : 'workbench'}`, `Добавить ${t.short === 'Стол' ? 'стол' : 'верстак'}`)}</button>${mine.length > 1 ? `<button class="btn pri" data-act="all" ${idle ? '' : 'disabled'}>${tr('Start all', 'Запустить всё')}</button>` : ''}<button class="btn no" data-act="reset">${tr('Reset all', 'Сбросить всё')}</button></div>`;
    drawSide(now);
  }
  function drawSide(now) {
    const run = running(now);
    side.innerHTML = run.length ? run.map(a => `<button class="rn ${a.at <= now ? 'ready' : ''}" data-act="jump" data-id="${a.bench}" data-at="${a.at}">${cell(a.i, a.q)}<span><b>${esc(a.text)}</b><small>${esc(a.title)}, ${a.at <= now ? tr('was ', 'было ') : ''}${when(a.at)}</small></span><strong class="num">${a.at <= now ? tr('ready', 'готово') : hms((a.at - now) / 1000)}</strong></button>`).join('') : `<p class="note">${tr('Nothing yet. Put cargo into a slot and press Start.', 'Пока пусто. Положи груз в ячейку и нажми «Запустить».')}</p>`;
  }
  /** Twice a second: only the numbers move, the page is rebuilt when something gets ready. */
  function tick() {
    const now = Date.now(); let flip = false;
    for (const e of list.querySelectorAll('.slot.run')) {
      const b = bench(e.closest('.bn').dataset.id), s = cellAt(b, b.cells[e.dataset.i], own(), now);
      if (s.ready) flip = true;
      e.style.setProperty('--p', (clamp(s.p, 0, 1) * 100).toFixed(1) + '%'); e.lastElementChild.textContent = hms(s.left);
    }
    for (const e of list.querySelectorAll('.bn.cash:not(.done)')) {
      const b = bench(e.dataset.id), s = washAt(b, now), put = (k, v) => { const x = e.querySelector(`[data-t=${k}]`); if (x && x.textContent !== v) x.textContent = v; };
      if (b.at && s.ready) flip = true;
      put('left', hms(s.left)); put('end', endText(b, s, now)); if (b.at) put('money', usd(s.money));
      e.querySelector('.bar').style.setProperty('--p', (s.p * 100).toFixed(1) + '%');
    }
    for (const e of side.querySelectorAll('.rn:not(.ready)')) { const l = (e.dataset.at - now) / 1000; if (l <= 0) flip = true; else e.lastElementChild.textContent = hms(l); }
    if (flip && !drag?.on) { if (list.contains(document.activeElement) && document.activeElement.matches('input')) drawSide(now); else draw(); }
  }

  // ---- windows
  function ownTime(id) {
    const k = kindOf(type, id), grades = k.grade ? GRADES : [''], key = g => `${type}:${id}${k.grade ? ':' + g : ''}`;
    modal(tr('Your own time', 'Своё время'), `<p>${tr(`${esc(k.n)}. How long does it take in the game <b>without mods</b>? The usual numbers come from players, enter yours if it differs.`, `${esc(k.n)}. Сколько это длится в игре <b>без модов</b>? Обычные числа собрали игроки, если у тебя другое, впиши своё.`)}</p>
      ${grades.map((n, g) => `<label class="row"><span style="min-width:80px">${n || tr('Time', 'Время')}</span><input class="inp num" data-g="${g}" style="flex:1" value="${hms(baseOf({ type, grade: g }, id, own()))}" placeholder="${hms(k.grade ? k.grade[g] : k.base)}"></label>`).join('')}
      <div class="row"><button class="btn pri" data-act="ok">${tr('Save', 'Сохранить')}</button><button class="btn no" data-act="std">${tr('Use the usual one', 'Вернуть обычное')}</button></div>`, {
      ok: (el, e, close, m) => {
        const got = [...m.querySelectorAll('[data-g]')].map(x => parseTime(x.value));
        if (got.some(x => x === null)) { toast(tr('Could not read the time', 'Не понял время'), tr('Type minutes or 1:05:00.', 'Напиши минуты или 1:05:00.'), '', 1, 4000); return; }
        for (const b of S.bench.list) if (b.type === type) settle(b, own(), Date.now());
        got.forEach((x, g) => { if (x === (k.grade ? k.grade[g] : k.base)) delete own()[key(g)]; else own()[key(g)] = x; });
        close(); save();
      },
      std: (el, e, close) => { for (const b of S.bench.list) if (b.type === type) settle(b, own(), Date.now()); grades.forEach((_, g) => delete own()[key(g)]); close(); save(); },
    });
  }
  const sure = (title, text, yes, f) => modal(title, `<p>${text}</p><div class="row"><button class="btn pri" data-act="ok">${yes}</button><button class="btn no" data-act="close">${tr('Cancel', 'Отмена')}</button></div>`, { ok: (el, e, close) => { close(); f(); } });

  // ---- drag from the palette, between cells, or out of a cell
  let drag = null, dragged = false;
  const down = e => { dragged = false; const s = e.target.closest('[data-drag]'); if (!s || e.button) return; const h = s.closest('.bn'); drag = { what: s.dataset.drag, id: s.dataset.id, x: e.clientX, y: e.clientY, html: s.outerHTML, from: h ? [h.dataset.id, +s.dataset.i] : null }; };
  const move = e => {
    if (!drag) return;
    if (!(e.buttons & 1)) { drop(); return; }
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      drag.on = true; const g = document.createElement('div'); g.className = 'ghost'; g.innerHTML = drag.html; document.body.append(g); drag.g = g; root.dataset.dragging = drag.what;
      for (const el of list.querySelectorAll('[data-drop=mod]')) el.classList.toggle('fit', drag.what === 'mod' && slotsOf(bench(el.closest('.bn').dataset.id))[el.dataset.i].includes(drag.id));
    }
    drag.g.style.transform = `translate(${e.clientX - 34}px,${e.clientY - 34}px)`;
  };
  const drop = () => { drag?.g?.remove(); drag = null; delete root.dataset.dragging; };
  const upEv = e => {
    if (!drag) return;
    const d = drag, on = d.on; drop();
    if (!on) return;
    dragged = true; // the click that follows belongs to the drag
    const to = document.elementFromPoint(e.clientX, e.clientY)?.closest(`[data-drop=${d.what}]`), b = to && bench(to.closest('.bn').dataset.id), i = to && +to.dataset.i;
    if (d.from && !(b?.id === d.from[0] && i === d.from[1]) && (!b || d.what === 'mod' ? !b || slotsOf(b)[i].includes(d.id) : !b.cells[i]?.at)) {
      const a = bench(d.from[0]); if (d.what === 'mod') { if (!change(a, () => { a.mods[d.from[1]] = null; })) return; } else a.cells[d.from[1]] = null;
    }
    if (!d.from && d.what === 'kind') picked[type] = d.id;
    if (b) { if (d.what === 'mod') putMod(b, i, d.id); else if (!b.cells[i]?.at) b.cells[i] = { k: d.id, d: 0, at: 0 }; }
    save(); draw();
  };
  root.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', upEv); addEventListener('pointercancel', drop);

  const of = el => bench(el.closest('.bn').dataset.id), acts = {
    pick: el => { picked[type] = el.dataset.id; draw(); }, pickmod: el => { pickedMod = pickedMod === el.dataset.id ? null : el.dataset.id; draw(); }, time: el => ownTime(el.dataset.id),
    slot: (el, e) => {
      const b = of(el), i = +el.dataset.i, c = b.cells[i], now = Date.now();
      if (e.shiftKey) b.cells = b.cells.map(x => x || { k: picked[type], d: 0, at: 0 });
      else if (c?.at) { if (!cellAt(b, c, own(), now).ready) return halt(b, i); c.at = 0; c.d = 0; }
      else b.cells[i] = c?.k === picked[type] ? null : { k: picked[type], d: 0, at: 0 };
      save();
    },
    mod: el => {
      const b = of(el), i = +el.dataset.i, ids = slotsOf(b)[i], cur = b.mods[i];
      if (pickedMod && ids.includes(pickedMod)) putMod(b, i, cur === pickedMod ? null : pickedMod);
      else { const free = ids.filter(x => t.cash || x === cur || !b.mods.includes(x)); putMod(b, i, free[free.indexOf(cur) + 1] ?? null); }
      save();
    },
    grade: el => { const b = of(el); change(b, () => { b.grade = +el.dataset.g; }); save(); },
    fill: el => { const b = of(el); b.cells = b.cells.map(x => x || { k: picked[type], d: 0, at: 0 }); save(); },
    start: el => { start(of(el), Date.now()); save(); }, collect: el => { collect(of(el), Date.now()); save(); },
    again: el => { const b = of(el), now = Date.now(); collect(b, now); start(b, now); save(); },
    stop: el => halt(of(el)), more: el => { const b = of(el); b.sum = clamp(b.sum + +el.dataset.v, 0, 1e9); save(); },
    copy: el => { const b = of(el); S.bench.list.splice(S.bench.list.indexOf(b) + 1, 0, make(type, b)); save(); },
    del: el => { const b = of(el), f = () => { S.bench.list = S.bench.list.filter(x => x !== b); save(); }; if (b.at || b.cells.some(c => c?.at)) sure(tr('Remove this workbench?', 'Убрать верстак?'), tr('Its timers are still running and will be lost.', 'На нём ещё идут таймеры, они пропадут.'), tr('Remove', 'Убрать'), f); else f(); },
    add: () => { S.bench.list.push(make(type)); save(); list.lastElementChild.scrollIntoView({ block: 'end' }); },
    all: () => { const now = Date.now(); for (const b of S.bench.list) if (b.type === type) start(b, now); save(); },
    reset: () => sure(tr('Reset all?', 'Сбросить всё?'), tr('All workbenches of this tab, with their mods and timers, will be gone.', 'Верстаки этой вкладки вместе с модами и таймерами пропадут.'), tr('Reset', 'Сбросить'), () => { S.bench.list = S.bench.list.filter(b => b.type !== type); S.bench.list.push(make(type)); save(); }),
    jump: el => { const b = bench(el.dataset.id); if (b.type !== type) { dispatchEvent(new CustomEvent('robrun:go', { detail: { id: 'timers', tab: b.type } })); return; } const n = list.querySelector(`[data-id="${b.id}"]`); n?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); n?.classList.add('look'); setTimeout(() => n?.classList.remove('look'), 900); },
    test: () => ring(),
  };
  delegate(root, Object.fromEntries(Object.entries(acts).map(([k, f]) => [k, (el, e) => { if (!dragged) f(el, e); }])));
  root.addEventListener('input', e => {
    const d = e.target.dataset;
    if (d.s) { S.sound[d.s] = d.s === 'vol' ? e.target.value / 100 : e.target.checked; if (d.s === 'vol') e.target.style.setProperty('--p', e.target.value + '%'); quiet = true; save(); quiet = false; }
    if (d.in === 'sum') { const b = of(e.target), v = parseMoney(e.target.value || '0'); e.target.classList.toggle('bad', v === null); if (v !== null) { b.sum = clamp(v, 0, 1e9); quiet = true; save(); quiet = false; e.target.closest('.bn').querySelector('[data-act=start]').disabled = !b.sum; tick(); } }
    if (d.in === 'clan') {
      const v = parseFloat(e.target.value.replace(',', '.') || '0'), ok = isFinite(v) && v >= 0 && v <= 500; e.target.classList.toggle('bad', !ok);
      if (ok) { S.bench.clan = v; for (const b of S.bench.list) if (BENCH[b.type].cash) change(b, () => { b.clan = v; }); save(); }
    }
    if (d.in === 'bags') { S.bench.bags = e.target.checked; save(); } if (d.in === 'fame') { S.bench.fame = +e.target.value; save(); }
  });
  root.addEventListener('focusout', e => { if (e.target.dataset.in === 'sum') { const b = of(e.target); if (b) e.target.value = b.sum ? usd(b.sum) : ''; e.target.classList.remove('bad'); } });
  tips(root, el => {
    if (drag?.on) return '';
    const b = el.closest('.bn') && of(el), mod = el.dataset.act === 'mod' || el.dataset.act === 'pickmod';
    if (mod && !el.dataset.id) return `<h4>${tr('Mod slot', 'Ячейка для мода')}</h4><div class="d">${tr('Takes: ', 'Подходит: ')}${slotsOf(b)[el.dataset.i].map(x => { const m = modOf(type, x); return `<span class="qn${m.q}">${esc(m.n)}</span> ${gain(m)}`; }).join(', ')}.</div>`;
    if (mod) { const m = modOf(type, el.dataset.id); return `<h4 class="qn${m.q}">${esc(m.n)}</h4><dl><dt>${m.add ? t.what : m.cells ? tr('Extra slots', 'Лишние ячейки') : tr('Affects', 'Влияет на')}</dt><dd class="lime">${gain(m)}</dd></dl>`; }
    const k = kindOf(type, b ? b.cells[el.dataset.i]?.k : el.dataset.id);
    if (!k) return '';
    if (!b) return `<h4 class="qn${k.q}">${esc(k.n)}</h4><dl><dt>${tr('Without mods', 'Без модов')}</dt><dd>${hms(baseOf({ type, grade: 0 }, k.id, own()))}</dd>${k.bag ? `<dt>${tr('Price of a bag', 'Цена пакета')}</dt><dd>${usd(k.bag)}</dd>` : ''}</dl>`;
    const s = cellAt(b, b.cells[el.dataset.i], own(), Date.now());
    return `<h4 class="qn${k.q}">${esc(k.n)}</h4><dl><dt>${tr('With mods', 'С модами')}</dt><dd>${hms(s.need)}</dd>${s.end ? `<dt>${s.ready ? tr('Was ready', 'Было готово') : tr('Will be ready', 'Будет готово')}</dt><dd>${when(s.end)}</dd>` : ''}</dl><div class="d">${s.ready ? tr('Click when you collect it.', 'Нажми, когда заберёшь.') : s.run ? tr('Click to stop this slot.', 'Нажми, чтобы остановить эту ячейку.') : tr('Click with the same cargo to take it out.', 'Нажми с тем же грузом, чтобы убрать.')}</div>`;
  });
  const un = onChange(draw), iv = setInterval(tick, 500);
  draw();
  return () => { un(); clearInterval(iv); drop(); removeEventListener('pointermove', move); removeEventListener('pointerup', upEv); removeEventListener('pointercancel', drop); };
}

export default {
  id: 'timers', n: tr('Timers', 'Таймеры'), title: tr('Timers', 'Таймеры'), ico: 'Icon_Watch',
  tabs: Object.entries(BENCH).map(([id, t]) => ({ id, n: t.tab, ico: t.ico })),
  keys: tab => tab === 'wash' ? [[tr('Drag', 'Тяни'), tr('Place a counter', 'Поставить счетчик')], [tr('LMB', 'ЛКМ'), tr('Change the counter', 'Сменить счетчик')]] : [[tr('Drag', 'Тяни'), tr('Place cargo or a mod', 'Положить груз или мод')], [tr('LMB', 'ЛКМ'), tr('Place, collect, stop', 'Положить, собрать, остановить')], [tr('Shift+LMB', 'Shift+ЛКМ'), tr('Fill the workbench', 'Заполнить верстак')]],
  foot: tr('Time without mods ÷ (1 + sum of the mods). Numbers: robrun.info, wikily, ROB RUN Wiki', 'Время без модов ÷ (1 + сумма модов). Числа: robrun.info, wikily, ROB RUN Wiki'),
  mount,
};

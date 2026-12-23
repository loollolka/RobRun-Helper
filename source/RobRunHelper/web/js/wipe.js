// "Конфискация": when the server ends, with reminders.
import { S, $, save, clamp, stamp, when, delegate, modal, onChange, plural, many, resetWorld } from './core.js';
import { tr } from './lang.js';
import { WIPE } from './rules.js';
import { wipeAt, lastOpening } from './calc.js';

const DAY = 86400000, two = n => String(n).padStart(2, '0');
const parts = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60]; };
const REMIND = [[1440, tr('24 hours before', 'За сутки')], [180, tr('3 hours before', 'За 3 часа')], [60, tr('1 hour before', 'За час')], [30, tr('30 minutes before', 'За 30 минут')]];

export default {
  id: 'wipe', n: tr('Wipe', 'Вайп'), title: tr('Confiscation', 'Конфискация'), ico: 'Icon_Realm',
  foot: tr(`A server lives for ${WIPE.days} days, then everything is confiscated. The game shows the exact time`, `Сервер живёт ${WIPE.days} дней, потом всё имущество забирают. Точное время показывает игра`),
  mount(root) {
    root.innerHTML = `<section class="wi"><div class="wi-c"></div>
      <div class="wi-g"><div><div class="sec">${tr('Time left in the game', 'Сколько осталось в игре')}</div><div class="box wi-b"><div class="wi-i">${[['d', tr('days', 'дней'), 6], ['h', tr('hours', 'часов'), 23], ['m', tr('minutes', 'минут'), 59]].map(([k, n, max]) => `<label><input class="inp num" data-k="${k}" inputmode="numeric" maxlength="2" placeholder="0" data-max="${max}"><span>${n}</span></label>`).join('')}<button class="btn pri" data-act="set">${tr('Set', 'Поставить')}</button></div>
        <p class="note">${tr('Enter the time from the "Confiscation in" line in the game. Or click here if the server opened on schedule:', 'Впиши время из строки «До конфискации» в игре. Или нажми, если сервер открылся по расписанию:')}</p>
        <div class="row">${[['eu', tr('Europe', 'Европа')], ['us', tr('USA', 'США')]].map(([r, n]) => `<button class="btn no s" data-act="plan" data-r="${r}">${n}, ${when(lastOpening(r, Date.now()))}</button>`).join('')}</div></div></div>
      <div><div class="sec">${tr('Remind me', 'Напомнить')}</div><div class="box wi-b wi-r">${REMIND.map(([m, n]) => `<label class="chk"><input type="checkbox" data-m="${m}" ${S.wipe.remind[m] ? 'checked' : ''}>${n}</label>`).join('')}</div></div></div>
      <div class="sec">${tr('After the confiscation', 'После конфискации')}</div><div class="box wi-b wi-n"><p>${tr('The court gives jail time for a confiscation too: record the sentence first, then start over. Shipments, money, items and workbenches are cleared, your years in jail and room runs stay.', 'При конфискации суд тоже даёт срок: сначала запиши приговор, потом начни с нуля. Обнулятся поставки, деньги, предметы и верстаки, а годы заключения и твои заходы в комнаты останутся.')}</p><div class="row"><button class="btn no" data-act="court">${tr('To the sentence', 'К приговору')}</button><button class="btn no" data-act="fresh">${tr('Start over', 'Начать с нуля')}</button></div></div></section>`;
    const box = $('.wi-c', root), inputs = root.querySelectorAll('.wi-i input');
    let shape = null;
    function draw() {
      const now = Date.now(), end = S.wipe.start && wipeAt(S.wipe.start), st = !end ? 'none' : end > now ? 'run' : 'past';
      if (st !== shape || box.dataset.end !== String(end)) {
        shape = st; box.dataset.end = String(end);
        box.innerHTML = st === 'run' ? `<small>${tr('Confiscation in', 'До конфискации осталось')}</small><strong class="num"></strong><div class="wi-d">${Array(WIPE.days).fill('<i><b></b></i>').join('')}</div><p>${tr('Everything is taken', 'Имущество заберут')} <b>${stamp(end)}</b><button class="link" data-act="off">${tr('Remove the timer', 'Убрать таймер')}</button></p>`
          : st === 'past' ? `<small>${tr('The confiscation is over', 'Конфискация прошла')}</small><strong>${stamp(end)}</strong><p>${tr('Enter the time of the new server.', 'Впиши время нового сервера.')}<button class="link" data-act="off">${tr('Remove', 'Убрать')}</button></p>` : `<small>${tr('Confiscation in', 'До конфискации осталось')}</small><strong class="dim">${tr('Not set', 'Не задано')}</strong><p>${tr('Enter the time from the game, and the countdown will show on every page.', 'Впиши время из игры, и отсчёт появится на всех страницах.')}</p>`;
      }
      if (st !== 'run') return;
      const [d, h, m, s] = parts(end - now), el = $('strong', box);
      el.textContent = `${d ? `${tr(`${many(d, 'day', 'days')}`, `${d} ${plural(d, 'день', 'дня', 'дней')}`)} ` : ''}${two(h)}:${two(m)}:${two(s)}`;
      el.className = `num ${end - now < 3600000 ? 'redt' : end - now < DAY ? 'tgt' : ''}`;
      box.querySelectorAll('.wi-d b').forEach((x, i) => { x.style.width = clamp((now - S.wipe.start) / DAY - i, 0, 1) * 100 + '%'; });
    }
    const set = start => { S.wipe.start = start; save(); inputs.forEach(i => { i.value = ''; }); };
    delegate(root, {
      set: () => { const v = Object.fromEntries([...inputs].map(i => [i.dataset.k, clamp(parseInt(i.value, 10) || 0, 0, +i.dataset.max)])), left = ((v.d * 24 + v.h) * 60 + v.m) * 60000; if (left) set(Date.now() + left - WIPE.days * DAY); else inputs[0].focus(); },
      plan: el => set(lastOpening(el.dataset.r, Date.now())), off: () => { S.wipe.start = 0; save(); }, court: () => dispatchEvent(new CustomEvent('robrun:go', { detail: { id: 'term' } })),
      fresh: () => modal(tr('Start over?', 'Начать с нуля?'), `<p>${tr('This clears unlocked and bought goods, money, items for barter and collections, the raid plan and all workbenches with their timers. It cannot be undone.', 'Обнулятся открытые и купленные товары, деньги, предметы для обмена и коллекций, план рейда и все верстаки с таймерами. Вернуть их не получится.')}</p><div class="row"><button class="btn pri" data-act="ok">${tr('Clear', 'Обнулить')}</button><button class="btn no" data-act="close">${tr('Cancel', 'Отмена')}</button></div>`, {
        ok: (el, e, close) => { resetWorld(); S.money.srv = 0; if (S.wipe.start && wipeAt(S.wipe.start) <= Date.now()) S.wipe.start = 0; close(); save(); },
      }),
    });
    root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('.wi-i')) root.querySelector('[data-act=set]').click(); });
    root.addEventListener('change', e => { const m = e.target.dataset.m; if (m) { S.wipe.remind[m] = e.target.checked ? 1 : 0; save(); } });
    draw();
    const iv = setInterval(draw, 500), un = onChange(draw);
    return () => { clearInterval(iv); un(); };
  },
};

// "Конфискация": when the server ends, with reminders.
import { S, $, save, clamp, stamp, when, delegate, modal, onChange, plural, resetWorld } from './core.js';
import { WIPE } from './rules.js';
import { wipeAt, lastOpening } from './calc.js';

const DAY = 86400000, two = n => String(n).padStart(2, '0');
const parts = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60]; };
const REMIND = [[1440, 'За сутки'], [180, 'За 3 часа'], [60, 'За час'], [30, 'За 30 минут']];

export default {
  id: 'wipe', n: 'Вайп', title: 'Конфискация', ico: 'Icon_Realm',
  foot: `Сервер живёт ${WIPE.days} дней, потом всё имущество забирают. Точное время показывает игра`,
  mount(root) {
    root.innerHTML = `<section class="wi"><div class="wi-c"></div>
      <div class="wi-g"><div><div class="sec">Сколько осталось в игре</div><div class="box wi-b"><div class="wi-i">${[['d', 'дней', 6], ['h', 'часов', 23], ['m', 'минут', 59]].map(([k, n, max]) => `<label><input class="inp num" data-k="${k}" inputmode="numeric" maxlength="2" placeholder="0" data-max="${max}"><span>${n}</span></label>`).join('')}<button class="btn pri" data-act="set">Поставить</button></div>
        <p class="note">Впиши время из строки «До конфискации» в игре. Или нажми, если сервер открылся по расписанию:</p>
        <div class="row">${[['eu', 'Европа'], ['us', 'США']].map(([r, n]) => `<button class="btn no s" data-act="plan" data-r="${r}">${n}, ${when(lastOpening(r, Date.now()))}</button>`).join('')}</div></div></div>
      <div><div class="sec">Напомнить</div><div class="box wi-b wi-r">${REMIND.map(([m, n]) => `<label class="chk"><input type="checkbox" data-m="${m}" ${S.wipe.remind[m] ? 'checked' : ''}>${n}</label>`).join('')}</div></div></div>
      <div class="sec">После конфискации</div><div class="box wi-b wi-n"><p>При конфискации суд тоже даёт срок: сначала запиши приговор, потом начни с нуля. Обнулятся поставки, деньги, предметы и верстаки, а годы заключения и твои заходы в комнаты останутся.</p><div class="row"><button class="btn no" data-act="court">К приговору</button><button class="btn no" data-act="fresh">Начать с нуля</button></div></div></section>`;
    const box = $('.wi-c', root), inputs = root.querySelectorAll('.wi-i input');
    let shape = null;
    function draw() {
      const now = Date.now(), end = S.wipe.start && wipeAt(S.wipe.start), st = !end ? 'none' : end > now ? 'run' : 'past';
      if (st !== shape || box.dataset.end !== String(end)) {
        shape = st; box.dataset.end = String(end);
        box.innerHTML = st === 'run' ? `<small>До конфискации осталось</small><strong class="num"></strong><div class="wi-d">${Array(WIPE.days).fill('<i><b></b></i>').join('')}</div><p>Имущество заберут <b>${stamp(end)}</b><button class="link" data-act="off">Убрать таймер</button></p>`
          : st === 'past' ? `<small>Конфискация прошла</small><strong>${stamp(end)}</strong><p>Впиши время нового сервера.<button class="link" data-act="off">Убрать</button></p>` : '<small>До конфискации осталось</small><strong class="dim">Не задано</strong><p>Впиши время из игры, и отсчёт появится на всех страницах.</p>';
      }
      if (st !== 'run') return;
      const [d, h, m, s] = parts(end - now), el = $('strong', box);
      el.textContent = `${d ? `${d} ${plural(d, 'день', 'дня', 'дней')} ` : ''}${two(h)}:${two(m)}:${two(s)}`;
      el.className = `num ${end - now < 3600000 ? 'redt' : end - now < DAY ? 'tgt' : ''}`;
      box.querySelectorAll('.wi-d b').forEach((x, i) => { x.style.width = clamp((now - S.wipe.start) / DAY - i, 0, 1) * 100 + '%'; });
    }
    const set = start => { S.wipe.start = start; save(); inputs.forEach(i => { i.value = ''; }); };
    delegate(root, {
      set: () => { const v = Object.fromEntries([...inputs].map(i => [i.dataset.k, clamp(parseInt(i.value, 10) || 0, 0, +i.dataset.max)])), left = ((v.d * 24 + v.h) * 60 + v.m) * 60000; if (left) set(Date.now() + left - WIPE.days * DAY); else inputs[0].focus(); },
      plan: el => set(lastOpening(el.dataset.r, Date.now())), off: () => { S.wipe.start = 0; save(); }, court: () => dispatchEvent(new CustomEvent('robrun:go', { detail: { id: 'term' } })),
      fresh: () => modal('Начать с нуля?', '<p>Обнулятся открытые и купленные товары, деньги, предметы для обмена и коллекций, план рейда и все верстаки с таймерами. Вернуть их не получится.</p><div class="row"><button class="btn pri" data-act="ok">Обнулить</button><button class="btn no" data-act="close">Отмена</button></div>', {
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

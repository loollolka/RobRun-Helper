// Shell: navigation, header, pills on the right, key bar.
import { S, $, save, ico, esc, delegate, hideTip, hms, span, host, setLang } from './core.js';
import { LANG, tr } from './lang.js';
import { wipeAt } from './calc.js';
import { running, startAlarms } from './alarms.js';
import term from './term.js';
import timers from './timers.js';
import map from './map.js';
import barter from './barter.js';
import coll from './coll.js';
import raid from './raid.js';
import wipe from './wipe.js';

const PAGES = [term, timers, map, barter, coll, raid, wipe];
const rail = $('#rail'), head = { title: $('#title'), tabs: $('#tabs'), pills: $('#pills') }, page = $('#page'), foot = $('#keys');
let cur = null, off = null;

function draw() {
  off?.(); off = null; hideTip();
  const p = cur, tab = p.tabs?.length ? (p.tabs.find(t => t.id === S.tabs[p.id]) || p.tabs[0]).id : null;
  document.body.dataset.page = p.id; document.body.dataset.tab = tab || '';
  head.title.textContent = p.title; document.title = `${p.n} — RobRun Helper`;
  head.tabs.innerHTML = (p.tabs || []).map(t => `<button class="tab" role="tab" data-act="tab" data-id="${t.id}" aria-selected="${t.id === tab}"><span>${t.ico ? ico(t.ico) : ''}${esc(t.n)}</span></button>`).join('');
  foot.innerHTML = (p.keys?.(tab) || []).map(([k, n]) => `<span class="k"><kbd>${k}</kbd>${esc(n)}</span>`).join('') + `<span class="r" title="${esc(p.foot || '')}">${esc(p.foot || '')}</span>`;
  rail.querySelectorAll('.rail-b').forEach(b => b.dataset.id === p.id ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  // a fresh element every time: listeners of the previous page go away together with it
  const box = document.createElement('div');
  box.className = `pg pg-${p.id}`; page.replaceChildren(box);
  off = p.mount(box, tab) || null;
}
export function go(id, tab) {
  cur = PAGES.find(p => p.id === id) || PAGES[0];
  S.page = cur.id; if (tab) S.tabs[cur.id] = tab;
  save(); draw();
}

rail.innerHTML = PAGES.map(p => `<button class="rail-b" data-act="go" data-id="${p.id}"><span class="rail-i">${ico(p.ico)}</span>${esc(p.n)}<span class="cnt" hidden></span></button>`).join('');
const acts = { go: el => go(el.dataset.id), tab: el => go(cur.id, el.dataset.id), bench: el => { S.tabs.timers = el.dataset.id; go('timers'); } };
delegate(rail, acts); delegate($('#head'), acts);
addEventListener('robrun:go', e => go(e.detail.id, e.detail.tab));

function pills() {
  const now = Date.now(), out = [], run = running(now), next = run.find(a => a.at > now), ready = run.filter(a => a.at <= now).length;
  if (S.wipe.start) {
    const left = (wipeAt(S.wipe.start) - now) / 1000;
    out.push(`<button class="pill ${left < 3600 ? 'bad' : left < 86400 ? 'warn' : ''}" data-act="go" data-id="wipe">${ico('Icon_Realm')}<small>${tr('Confiscation', 'Конфискация')}</small><span class="num">${left > 0 ? span(left) : tr('over', 'прошла')}</span></button>`);
  }
  if (next) out.push(`<button class="pill" data-act="bench" data-id="${S.bench.list.find(b => b.id === next.bench)?.type}">${ico('Icon_Watch')}<small>${esc(next.title)}</small><span class="num">${hms((next.at - now) / 1000)}</span></button>`);
  const html = out.join('');
  if (head.pills.dataset.h !== html) { head.pills.innerHTML = html; head.pills.dataset.h = html; }
  const c = rail.querySelector('[data-id=timers] .cnt');
  c.hidden = !ready; c.textContent = ready;
}
setInterval(pills, 500);

// ---- language: index.html is written in English
for (const b of $('#lang').children) { b.setAttribute('aria-pressed', b.lang === LANG); b.addEventListener('click', () => setLang(b.lang)); }
if (LANG === 'ru') {
  document.documentElement.lang = 'ru'; rail.setAttribute('aria-label', 'Разделы'); $('#lang').setAttribute('aria-label', 'Язык');
  const z = $('#zoom'), [size, less, reset, more] = z.children;
  z.setAttribute('aria-label', 'Размер интерфейса'); size.textContent = 'Размер'; less.setAttribute('aria-label', 'Мельче'); reset.title = 'Вернуть 100%'; more.setAttribute('aria-label', 'Крупнее');
}

// ---- size of the interface: the window does the zooming, the page only asks for more or less
if (host) {
  const box = $('#zoom'), ask = d => host.postMessage({ t: 'zoom', d }), show = v => { box.children[2].textContent = `${Math.round(v * 100)}%`; };
  const KEYS = { Equal: 1, NumpadAdd: 1, Minus: -1, NumpadSubtract: -1, Digit0: 0, Numpad0: 0 };
  box.hidden = false; show(window.__SIZE__ || 1);
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (b) ask(+b.dataset.d); });
  addEventListener('keydown', e => { if (e.ctrlKey && !e.altKey && e.code in KEYS) { e.preventDefault(); ask(KEYS[e.code]); } });
  host.addEventListener('message', e => { if (e.data?.t === 'zoom') show(e.data.v); });
}

addEventListener('contextmenu', e => { if (!e.target.closest('input')) e.preventDefault(); });
startAlarms(); pills(); go(S.page);

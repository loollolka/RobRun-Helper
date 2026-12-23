// Shared pieces: state, host bridge, formatting, small html helpers.
import G from '../data/game.js';
import EN from '../data/game-en.js';
import { host, KEY, LANG, stored, tr } from './lang.js';
import { migrate } from './migrate.js';

// the data comes in Russian with the English texts of the game in a file of their own
if (LANG === 'en') {
  for (const b of G.branches) b.n = EN.branches[b.id];
  for (const n of G.nodes) { [n.n] = EN.nodes[n.id]; if (n.d) n.d = EN.nodes[n.id][1]; }
  for (const id in G.items) G.items[id].n = EN.items[id];
  for (const no in G.tattooTexts) [G.tattooTexts[no].n, G.tattooTexts[no].d] = EN.tattoos[no];
}

export { G, host };
export const NODE = Object.fromEntries(G.nodes.map(n => [n.id, n]));
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** Soft hyphens for long Russian words: Chromium on Windows has no hyphenation dictionary. */
export const hyph = s => s.replace(/[А-Яа-яёЁ]{11,}/g, w => w.replace(/(?<=.{2}[аеёиоуыэюя])(?=[бвгджзклмнпрстфхцчшщ][аеёиоуыэюя].{2})|(?<=.{2}[аеёиоуыэюя][бвгджзклмнпрстфхцчшщ])(?=[бвгджзклмнпрстфхцчшщ][аеёиоуыэюя].)/gi, '\u00AD'));
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---- pictures. File names are lower case without spaces, see tools/build_data.py
const slug = n => n.replace(/\s+/g, '').toLowerCase();
export const pic = n => `img/it/${slug(n)}.webp`;
export const img = n => `<img src="${pic(n)}" alt="" draggable="false">`;
export const ico = (n, cls = '') => `<i class="ico ${cls}" style="--i:url(../img/ui/${slug(n)}.webp)"></i>`;
export const RARITY = [tr('Common', 'Обычный'), tr('Uncommon', 'Необычный'), tr('Rare', 'Редкий'), tr('Epic', 'Эпический'), tr('Legendary', 'Легендарный'), tr('Exotic', 'Экзотический')];

// ---- numbers
const NB = tr(',', '\u202f');
/** A number with the decimal mark of the language. */
export const num = n => tr(String(n), String(n).replace('.', ','));
export const int = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, NB);
export const usd = n => '$' + int(n);
export function short(n) {
  const f = (v, en, ru) => '$' + num(Math.round(v * 100) / 100) + tr(en, '\u202f' + ru);
  return n >= 1e6 ? f(n / 1e6, 'M', 'млн') : n >= 1e4 ? f(Math.round(n / 100) / 10, 'K', 'тыс') : usd(n);
}
export const plural = (n, a, b, c) => { const x = Math.abs(n) % 100, y = x % 10; return Number.isInteger(n) ? (y === 1 && x !== 11 ? a : y >= 2 && y <= 4 && (x < 12 || x > 14) ? b : c) : b; };
/** English: 1 bush, 2 bushes. */
export const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
export const years = n => tr(many(n, 'year', 'years'), `${n} ${plural(n, 'год', 'года', 'лет')}`);
const two = n => String(n).padStart(2, '0');
/** 3725 → 1:02:05, 65 → 1:05 */
export function hms(sec) {
  sec = Math.max(0, Math.ceil(sec - 1e-6));
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}
/** 95000 s → 1d 2h */
export function span(sec) {
  sec = Math.max(0, Math.round(sec));
  const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60);
  if (d) return tr(`${d}d ${h}h`, `${d} д ${h} ч`);
  if (h) return tr(`${h}h ${m}m`, `${h} ч ${m} мин`);
  return m ? tr(`${m} min`, `${m} мин`) : tr(`${sec} s`, `${sec} с`);
}
/** "40", "40:05", "1:02:05" → seconds; one number counts as minutes */
export function parseTime(t) {
  const p = String(t).trim().replace(',', '.').split(/[:\s]+/).map(Number);
  if (!p.length || p.some(x => !isFinite(x) || x < 0)) return null;
  const s = p.length === 1 ? p[0] * 60 : p.reduce((a, x) => a * 60 + x, 0);
  return s > 0 ? Math.round(s) : null;
}
/** "1,5 млн", "250к", "1 250 000" → number */
export function parseMoney(t) {
  const m = /^([\d.,]+)(млрд|млн|кк|kk|тыс|[мmтtкk])?\.?$/.exec(String(t).toLowerCase().replace(/[\s\u202f\u00a0$_]/g, ''));
  if (!m) return null;
  const k = { 'млрд': 1e9, 'млн': 1e6, 'м': 1e6, m: 1e6, kk: 1e6, 'кк': 1e6, 'тыс': 1e3, 'т': 1e3, t: 1e3, 'к': 1e3, k: 1e3 }[m[2]] || 1;
  const n = k > 1 ? parseFloat(/^\d{1,3}(,\d{3})+(\.|$)/.test(m[1]) && LANG === 'en' ? m[1].replace(/,/g, '') : m[1].replace(',', '.')) : parseInt(m[1].replace(/[.,]/g, ''), 10);
  return isFinite(n) ? Math.round(n * k) : null;
}
const WD = tr('Sun Mon Tue Wed Thu Fri Sat', 'вс пн вт ср чт пт сб').split(' '), MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
export const clock = ms => { const d = new Date(ms); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
/** today → at 19:15, tomorrow → tomorrow at 09:47, later → Fri, 25 Dec at 09:47 */
export const when = ms => { const a = new Date(), b = new Date(ms), d = Math.round((new Date(b).setHours(0, 0, 0, 0) - a.setHours(0, 0, 0, 0)) / 86400000); return Math.abs(d) > 1 ? stamp(ms) : `${d === 0 ? '' : d === 1 ? tr('tomorrow ', 'завтра ') : tr('yesterday ', 'вчера ')}${tr('at', 'в')} ${clock(ms)}`; };
export const stamp = ms => { const d = new Date(ms); return `${WD[d.getDay()]}, ${tr(`${d.getDate()} ${MON[d.getMonth()]} at`, `${two(d.getDate())}.${two(d.getMonth() + 1)} в`)} ${clock(ms)}`; };

// ---- state
const DEFAULT = {
  v: 2, lang: 'en', page: 'term', tabs: {},
  tree: { open: {}, have: {}, view: null },
  // lenny: 0 the debt is still there, 1 paid now, 2 paid before; srv and today = years already taken on this server and today
  money: { bank: 0, cash: 0, clan: 0, other: 0, lenny: 0, today: 0, srv: 0, total: 0, off: 0 },
  bench: { list: [], seq: 0, time: {}, bags: false, fame: 0, clan: 0 },
  sound: { on: true, vol: .6, note: true },
  rooms: {}, map: {},
  have: {},
  coll: { have: {}, done: {} },
  raid: { plan: [], own: [0, 0, 0] },
  wipe: { start: 0, remind: { 1440: 1, 180: 1, 60: 1, 30: 1 } },
};
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
function fill(def, got) {
  if (!isObj(got)) return structuredClone(def);
  const o = { ...got };
  for (const k in def) o[k] = isObj(def[k]) ? fill(def[k], got[k]) : (typeof got[k] === typeof def[k] || def[k] === null) && Array.isArray(got[k]) === Array.isArray(def[k]) ? got[k] : structuredClone(def[k]);
  return o;
}
export const S = fill(DEFAULT, migrate(stored()));
let timer = 0;
export function flush() {
  if (!timer) return;
  clearTimeout(timer); timer = 0;
  const json = JSON.stringify(S);
  if (host) host.postMessage({ t: 'save', json });
  else try { localStorage.setItem(KEY, json); } catch { /* storage is full or blocked */ }
}
/** The page starts again in the other language; the window also changes its own menu. */
export function setLang(lang) {
  if (lang === LANG) return;
  S.lang = lang; clearTimeout(timer); timer = 0;
  const json = JSON.stringify(S);
  if (host) host.postMessage({ t: 'lang', json }); else { localStorage.setItem(KEY, json); location.reload(); }
}
const subs = new Set();
/** Runs after every change of the state; returns the unsubscribe function. */
export const onChange = f => { subs.add(f); return () => subs.delete(f); };
export function save() {
  clearTimeout(timer); timer = setTimeout(flush, 200);
  for (const f of subs) f();
}
/** The window asks for the last unsaved changes before it closes. */
window.__flush = () => { if (!timer) return null; clearTimeout(timer); timer = 0; return JSON.stringify(S); };
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => document.hidden && flush());

const dayOf = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
/** Years taken today are counted per calendar day of this PC. */
export function markDay() { S.money.day = dayOf(new Date()); }
if (S.money.day && S.money.day !== dayOf(new Date())) { S.money.today = 0; delete S.money.day; }
/** Confiscation takes everything: goods, money, barter stock, collection items, benches. The years stay. */
export function resetWorld() {
  S.tree = { open: {}, have: {}, view: null };
  Object.assign(S.money, { bank: 0, cash: 0, clan: 0, other: 0, off: 0 });
  if (S.money.lenny === 1) S.money.lenny = 2;
  S.have = {}; S.coll.have = {}; S.bench.list = []; S.raid = { plan: [], own: [0, 0, 0] };
}

/** Changes a counter in a plain {id: n} object and drops zeroes. */
export function bump(o, id, d, max = 9999) {
  const n = clamp((o[id] || 0) + d, 0, max);
  if (n) o[id] = n; else delete o[id];
  return n;
}

// ---- pieces of html
export const stepper = (act, id, n, cls = '') => `<span class="step ${cls}" data-id="${esc(id)}"><button type="button" data-act="${act}" data-d="-1" aria-label="${tr('Less', 'Меньше')}">−</button><output>${n}</output><button type="button" data-act="${act}" data-d="1" aria-label="${tr('More', 'Больше')}">+</button></span>`;
export const cell = (icon, q, inner = '', cls = '', attrs = '') => `<span class="cell q${q} ${cls}" ${attrs}>${img(icon)}${inner}</span>`;

/** One listener per page: <button data-act="name"> calls acts.name(element, event). */
export function delegate(root, acts, type = 'click', attr = 'act') {
  const f = e => {
    const el = e.target.closest(`[data-${attr}]`);
    if (el && root.contains(el)) acts[el.dataset[attr]]?.(el, e);
  };
  root.addEventListener(type, f);
}

// ---- tooltip
const tip = $('#tip');
/** The tooltip stands right or left of its element; data-gap keeps it further away. */
export function showTip(html, at) {
  tip.innerHTML = html; tip.hidden = false;
  const r = at.getBoundingClientRect(), w = tip.offsetWidth, hgt = tip.offsetHeight, gap = +at.dataset.gap || 12;
  let x = r.right + gap, y = r.top;
  if (x + w > innerWidth - 8) x = r.left - w - gap;
  if (x < 8) { x = clamp(r.left, 8, innerWidth - w - 8); y = r.bottom + 10; if (y + hgt > innerHeight - 8) y = r.top - hgt - 10; }
  tip.style.transform = `translate(${Math.round(x)}px,${Math.round(clamp(y, 8, innerHeight - hgt - 8))}px)`;
}
export const hideTip = () => { tip.hidden = true; };
/** Tooltips for everything under root that has data-tip; text(el) returns html. The answer rewrites the one in sight. */
export function tips(root, text) {
  let cur = null;
  root.addEventListener('pointerover', e => {
    const el = e.target.closest('[data-tip]');
    if (el === cur) return;
    cur = el;
    const html = el && e.pointerType !== 'touch' && text(el);
    if (html) showTip(html, el); else hideTip();
  });
  root.addEventListener('pointerleave', () => { cur = null; hideTip(); });
  return () => { const html = cur && text(cur); if (html) showTip(html, cur); };
}

/** A short message at the bottom. act = ['Undo', f] adds a button. */
export function toast(title, text = '', icon = '', q = 1, ms = 7000, act = null) {
  const d = document.createElement('div');
  d.className = 'toast';
  d.innerHTML = `${icon ? cell(icon, q) : '<span></span>'}<div><b>${esc(title)}</b>${esc(text)}</div>${act ? `<button class="btn s">${esc(act[0])}</button>` : ''}`;
  $('#toasts').append(d);
  const end = () => d.remove();
  d.addEventListener('click', e => { end(); if (act && e.target.closest('.btn')) act[1](); }); setTimeout(end, ms);
}

export function modal(title, body, acts = {}) {
  const m = document.createElement('div');
  m.className = 'modal';
  m.innerHTML = `<div role="dialog" aria-label="${esc(title)}"><div class="sec">${esc(title)}<span class="r"><button class="ib" data-act="close" aria-label="${tr('Close', 'Закрыть')}">${ico('Icon_Cancel')}</button></span></div><div class="in">${body}</div></div>`;
  const close = () => { m.remove(); removeEventListener('keydown', key, true); };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  addEventListener('keydown', key, true);
  m.addEventListener('pointerdown', e => { if (e.target === m) close(); });
  delegate(m, { close, ...Object.fromEntries(Object.entries(acts).map(([k, f]) => [k, (el, e) => f(el, e, close, m)])) });
  document.body.append(m);
  m.querySelector('input,button.btn')?.focus();
  return { el: m, close };
}

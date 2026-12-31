import { WORKS, T } from './content.js?v=2';
const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
let lang = 'en'; try { lang = localStorage.getItem('lang') === 'pl' ? 'pl' : 'en'; } catch {}
const thumb = p => Object.assign(el('img'), { src: `photos/${p.f}-s.webp`, alt: '', width: 72, height: 54 });
let level = 'world', stage = null, open = -1;

// ---------- the list and the labels on the map
const list = $('#list'), labels = $('#labels'), marks = [];
WORKS.forEach((w, i) => {
  const b = el('button', 'row'), txt = el('span', 'txt'), pic = w.photos[0] ? thumb(w.photos[0]) : el('span', 'none');
  txt.append(el('span', 'name'), el('span', 'place')); b.append(pic, txt);
  b.onclick = () => show(i); hover(b, i); const li = el('li'); li.append(b); list.append(li); w.row = b;
  if (w.at) {
    const m = el('button', 'mark'); m.append(el('span')); m.onclick = () => show(i); hover(m, i); m.tabIndex = -1;
    m.dataset.side = w.side;
    labels.append(m); marks.push({ e: m, at: w.at, level: w.pl_ ? 'poland' : 'world', w });
  }
});
const pl = el('button', 'mark'); pl.dataset.side = 'l'; pl.append(el('span')); pl.onclick = () => go('poland'); pl.tabIndex = -1; labels.append(pl);
marks.push({ e: pl, at: [19.2, 51.6], level: 'world' });
const back = $('#world'); back.onclick = () => go('world');
function hover(b, i) {
  const on = () => { stage?.light(i); if (WORKS[i].at) go(WORKS[i].pl_ ? 'poland' : 'world'); }, off = () => stage?.light(-1);
  b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') on(); }); b.addEventListener('focus', on);
  b.addEventListener('pointerleave', off); b.addEventListener('blur', off);
}
function go(l) { level = l; stage?.look(l); back.hidden = l === 'world'; }

// ---------- language
function speak(l) {
  lang = l; const t = T[l]; document.documentElement.lang = l;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t[e.dataset.t]; });
  document.querySelectorAll('[data-label]').forEach(e => e.setAttribute('aria-label', t[e.dataset.label]));
  WORKS.forEach(w => { const c = w.row.lastChild.children; c[0].textContent = w[l].name; c[1].textContent = w[l].place; });
  marks.forEach(m => { m.e.firstChild.textContent = m.w ? m.w.tag : t.poland; });
  const b = $('#lang'); b.textContent = l === 'en' ? 'PL' : 'EN'; b.lang = l === 'en' ? 'pl' : 'en';
  b.setAttribute('aria-label', l === 'en' ? 'Polski' : 'English');
  if (open > -1) fill(open);
  try { localStorage.setItem('lang', l); } catch {}
}
$('#lang').onclick = () => speak(lang === 'en' ? 'pl' : 'en');

// ---------- one work, full screen
const box = $('#work'), pic = $('#pic');
function weave(i) {                                            // stand-in picture until the photos arrive
  const c = el('canvas'); c.width = 1600; c.height = 1200; const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, 1600, 1200); x.globalCompositeOperation = 'lighter'; x.lineWidth = 1.3;
  const n = 420, k = [2, 3, 5, 4, 7, 6, 51, 34, 11][i] || 2;
  const at = j => { const a = j / n * Math.PI * 2 - Math.PI / 2; return [800 + 700 * Math.cos(a), 600 + 540 * Math.sin(a)]; };
  for (let j = 0; j < n; j++) { x.strokeStyle = `rgba(${232 + 20 * (j % 2)},${184 + 40 * (j % 2)},${74 + 90 * (j % 2)},.34)`; x.beginPath(); x.moveTo(...at(j)); x.lineTo(...at(j * k % n)); x.stroke(); }
  return c;
}
const thumbs = $('#thumbs');
function mark() {                                              // which photo is on screen: caption and active thumbnail
  const n = Math.round(pic.scrollLeft / pic.clientWidth) || 0, p = WORKS[open]?.photos[n];
  $('#cap').textContent = p?.[lang] ?? ''; [...thumbs.children].forEach((b, j) => b.setAttribute('aria-current', j === n));
}
pic.addEventListener('scroll', mark, { passive: true });
function fill(i) {
  const w = WORKS[i], d = w[lang], many = w.photos.length > 1;
  $('#wname').textContent = d.name; $('#wplace').textContent = d.place; $('#wtext').textContent = d.text; $('#credit').textContent = w.credit ?? '';
  pic.replaceChildren(...(w.photos.length ? w.photos.map((p, n) => Object.assign(el('img'), { src: `photos/${p.f}.webp`, alt: [d.name, d.place, p[lang]].filter(Boolean).join(', '), loading: n ? 'lazy' : 'eager' })) : [weave(i)]));
  thumbs.replaceChildren(...(many ? w.photos.map((p, n) => {
    const b = el('button'); b.append(thumb(p)); b.setAttribute('aria-label', `${T[lang].photo} ${n + 1}`);
    b.onclick = () => pic.scrollTo({ left: n * pic.clientWidth, behavior: still ? 'auto' : 'smooth' }); return b;
  }) : []));
  pic.scrollLeft = 0; $('#soon').hidden = w.photos.length > 0; mark();
}
let timer;
function show(i) {
  const first = open < 0; open = i; const w = WORKS[i];
  if (w.at) { go(w.pl_ ? 'poland' : 'world'); stage?.dive(i); } stage?.light(i);
  if (location.hash !== '#' + w.id) history.replaceState(null, '', '#' + w.id);
  clearTimeout(timer);
  timer = setTimeout(() => { fill(i); if (!box.open) { box.showModal(); mark(); } }, first && w.at && stage && !still ? 850 : 0);
}
box.addEventListener('close', () => { const w = WORKS[open]; open = -1; stage?.light(-1); go(w.pl_ ? 'poland' : 'world'); history.replaceState(null, '', '#works'); w.row.focus({ preventScroll: true }); });
$('#close').onclick = () => box.close();
const turn = d => show((open + d + WORKS.length) % WORKS.length);
$('#prev').onclick = () => turn(-1); $('#next').onclick = () => turn(1);
box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') turn(-1); if (e.key === 'ArrowRight') turn(1); });
function route() { const i = WORKS.findIndex(w => '#' + w.id === location.hash); if (i > -1 && i !== open) { $('#works').scrollIntoView(); show(i); } }
addEventListener('hashchange', route);

// ---------- contact
$('#copy').onclick = async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('studio@codexchaos.com'); b.textContent = T[lang].copied; }
  catch { getSelection().selectAllChildren($('#mail')); }
  setTimeout(() => { b.textContent = T[lang].copy; }, 2200);
};

speak(lang); go('world');
try {
  const { start } = await import('./threads.js?v=1');
  stage = start({ canvas: $('#stage'), phiSlot: $('#phi'), mapSlot: $('#map'), about: $('#about') });
  document.documentElement.classList.add('webgl');
  stage.onFrame = ({ ready, project }) => {
    labels.style.opacity = open > -1 ? 0 : ready; labels.inert = ready < .6 || open > -1;
    if (ready > .01) for (const m of marks) {
      const on = m.level === level; m.e.classList.toggle('on', on);
      if (on) { const [x, y] = project(m.at); m.e.style.transform = `translate(${x}px,${y}px)`; }
    }
  };
} catch (err) { console.warn('3D view unavailable, showing the list only', err); }
route();

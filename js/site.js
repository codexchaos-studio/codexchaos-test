import { WORKS, PLACES, T } from './content.js?v=3';
const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
let lang = 'en'; try { lang = localStorage.getItem('lang') === 'pl' ? 'pl' : 'en'; } catch {}
const thumb = p => Object.assign(el('img'), { src: `photos/${p.f}-s.webp`, alt: '', width: 72, height: 54 });
let level = 'world', stage = null, open = -1;

// ---------- the list (grouped by place) and the labels on the map
const list = $('#list'), labels = $('#labels'), marks = [], groups = [];
function row(w, i) {
  const b = el('button', 'row'), txt = el('span', 'txt');
  txt.append(el('span', 'name'), el('span', 'place')); b.append(w.photos[0] ? thumb(w.photos[0]) : el('span', 'none'), txt);
  b.onclick = () => show(i); hover(b, w.p); w.row = b; return b;
}
for (const [id, place] of Object.entries(PLACES)) {
  const mine = WORKS.map((w, i) => [w, i]).filter(([w]) => w.p === id), li = el('li'), lead = mine.find(([w]) => w.photos[0])[0];
  if (mine.length === 1) li.append(row(...mine[0]));
  else {                                                       // several works in one city open as a group
    const d = el('details'), s = el('summary', 'row'), txt = el('span', 'txt'), ul = el('ul');
    d.name = 'place'; txt.append(el('span', 'name'), el('span', 'place')); s.append(thumb(lead.photos[0]), txt); hover(s, id);
    for (const m of mine) { const x = el('li'); x.append(row(...m)); ul.append(x); }
    d.append(s, ul); li.append(d); groups.push({ d, s, place, n: mine.length }); place.group = d;
  }
  list.append(li);
  const m = el('button', 'mark'); m.append(el('span')); m.onclick = () => show(mine[0][1]); hover(m, id); m.tabIndex = -1;
  m.dataset.side = place.side; if (mine.length === 1 && place.pl_) m.classList.add('minor'); labels.append(m);
  marks.push({ e: m, at: place.at, level: place.pl_ ? 'poland' : 'world', place, n: mine.length });
}
const pl = el('button', 'mark'); pl.dataset.side = 'rb'; pl.append(el('span')); pl.onclick = () => go('poland'); pl.tabIndex = -1; labels.append(pl);
marks.push({ e: pl, at: [19.2, 51.6], level: 'world', n: WORKS.filter(w => PLACES[w.p].pl_).length });
const back = $('#world'); back.onclick = () => go('world');
const home = id => PLACES[id].pl_ ? 'poland' : 'world';
function hover(b, id) {
  const on = () => { stage?.light(id); go(home(id)); }, off = () => stage?.light('');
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
  groups.forEach(g => { const c = g.s.lastChild.children; c[0].textContent = g.place[l]; c[1].textContent = t.count(g.n); });
  marks.forEach(m => { const s = m.e.firstChild; s.textContent = m.place ? m.place[l] : t.poland; if (m.n > 1) s.append(' ', el('small', '', String(m.n))); });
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
  const n = 420, k = [51, 34, 11, 7, 5][i % 5];
  const at = j => { const a = j / n * Math.PI * 2 - Math.PI / 2; return [800 + 700 * Math.cos(a), 600 + 540 * Math.sin(a)]; };
  for (let j = 0; j < n; j++) { x.strokeStyle = `rgba(${232 + 20 * (j % 2)},${184 + 40 * (j % 2)},${74 + 90 * (j % 2)},.34)`; x.beginPath(); x.moveTo(...at(j)); x.lineTo(...at(j * k % n)); x.stroke(); }
  return c;
}
const thumbs = $('#thumbs');
function mark() {                                              // which photo is on screen: caption and active thumbnail
  const n = Math.round(pic.scrollLeft / pic.clientWidth) || 0, p = WORKS[open]?.photos[n];
  $('#cap').textContent = [p?.[lang], p?.by && `${T[lang].by} ${p.by}`].filter(Boolean).join('. '); [...thumbs.children].forEach((b, j) => b.setAttribute('aria-current', j === n));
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
  const near = WORKS.map((x, j) => j).filter(j => WORKS[j].p === w.p && j !== i);
  $('#others').replaceChildren(...near.map(j => {
    const b = el('button'), x = WORKS[j]; b.append(x.photos[0] ? thumb(x.photos[0]) : el('span', 'none')); b.title = x[lang].name;
    b.setAttribute('aria-label', x[lang].name); b.onclick = () => show(j); return b;
  })); $('#more').hidden = !near.length;
  pic.scrollLeft = 0; $('#soon').hidden = w.photos.length > 0; mark();
}
let timer;
function show(i) {
  const first = open < 0; open = i; const w = WORKS[i];
  go(home(w.p)); stage?.dive(w.p); stage?.light(w.p);
  if (location.hash !== '#' + w.id) history.replaceState(null, '', '#' + w.id);
  clearTimeout(timer);
  timer = setTimeout(() => { fill(i); if (!box.open) { box.showModal(); mark(); } }, first && stage && !still ? 850 : 0);
}
box.addEventListener('close', () => { const w = WORKS[open]; open = -1; stage?.light(''); go(home(w.p)); if (PLACES[w.p].group) PLACES[w.p].group.open = true; history.replaceState(null, '', '#works'); w.row.focus({ preventScroll: true }); });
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
  const { start } = await import('./threads.js?v=2');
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

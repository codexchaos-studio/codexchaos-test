import { WORKS, PLACES, LINE, T } from './content.js?v=12';
const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
let lang = 'en'; try { lang = localStorage.getItem('lang') === 'pl' ? 'pl' : 'en'; } catch {}
const thumb = p => Object.assign(el('img'), { src: `photos/${p.f}-s.webp`, alt: '', width: 72, height: 54 });
let level = 'world', stage = null, open = -1;

// ---------- the list (one round picture per place) and the labels on the map
const list = $('#list'), labels = $('#labels'), marks = [], shadow = $('#shade');
for (const [id, place] of Object.entries(PLACES)) {
  const mine = WORKS.map((w, i) => [w, i]).filter(([w]) => w.p === id), lead = mine.find(([w]) => w.photos[0])[0];
  const b = el('button', 'row'), li = el('li'); b.append(thumb(lead.photos[0]), el('span', 'name'));
  b.onclick = () => show(mine[0][1]); hover(b, id); place.row = b; li.append(b); list.append(li);
  const m = el('button', 'mark'); m.append(el('span')); m.onclick = () => show(mine[0][1]); m.tabIndex = -1;
  m.dataset.side = place.side; if (mine.length === 1 && place.pl_) m.classList.add('minor'); labels.append(m);
  marks.push({ e: m, id, at: place.at, level: place.pl_ ? 'poland' : 'world', place, n: mine.length });
}
const pl = el('button', 'mark'); pl.onclick = () => go('poland'); pl.tabIndex = -1; labels.append(pl);
marks.push({ e: pl, at: [19.2, 51.6], level: 'world', n: WORKS.filter(w => PLACES[w.p].pl_).length });
const back = $('#world'); back.onclick = () => go('world');
const home = id => PLACES[id].pl_ ? 'poland' : 'world';
function hover(b, id) {
  const on = () => { if (!quiet) near(id); };
  b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') on(); }); b.addEventListener('focus', on);
  b.addEventListener('pointerleave', () => away(180)); b.addEventListener('blur', () => away(180));
}
function go(l) { level = l; stage?.look(l); back.hidden = l === 'world'; }

// Pointing at a place brings the map closer, pointing away sends it back to the whole world.
let quiet = false, leaving = 0, settled = 0, wait = 0, wish = null, target = '', last = [0, 0];
const map = $('#map'), works = $('#works');
function stay() { clearTimeout(leaving); leaving = 0; }
function away(ms) { if (!leaving && open < 0) leaving = setTimeout(() => { leaving = 0; target = ''; stage?.light(''); go('world'); }, ms); }
function near(id, pin) {
  stay(); if (target === id || open > -1) return;
  if (level !== home(id) || !target) settled = performance.now() + 700;
  target = id; level = home(id); back.hidden = true; stage?.light(id); stage?.near(id, pin);
}
// On the map the marks move while it zooms, so only real pointer movement counts, and there is some slack around the marks.
map.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || Math.hypot(e.clientX - last[0], e.clientY - last[1]) < 2) return;
  last = [e.clientX, e.clientY];
  const b = map.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, dist = m => m.xy ? Math.hypot(m.xy[0] - x, m.xy[1] - y) : 1e9;
  const shown = marks.filter(m => m.e.classList.contains('on')).sort((p, q) => dist(p) - dist(q));
  const hit = dist(shown[0] ?? {}) < 16 ? shown[0] : shown.find(m => m.e.contains(e.target));
  if (target && performance.now() < settled && hit?.id !== target) return stay();   // still flying: neighbours slide under the pointer
  if (hit !== wish) { wish = hit; clearTimeout(wait); if (hit) wait = setTimeout(() => {   // a short rest on a mark, so crossing one on the way does nothing
    if (hit.id) near(hit.id, hit.xy); else if (target !== 'poland') { stay(); target = 'poland'; settled = performance.now() + 900; go('poland'); }
  }, 120); }
  if (hit) return stay();
  if (!target) return;
  const close = target === 'poland' ? marks.filter(m => m.level === 'poland') : marks.filter(m => m.id === target);
  if (close.some(m => dist(m) < (target === 'poland' ? 110 : 45))) stay(); else away(target === 'poland' ? 450 : 200);
});
map.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { clearTimeout(wait); wish = null; away(180); } });

// ---------- language
function speak(l) {
  lang = l; const t = T[l]; document.documentElement.lang = l;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t[e.dataset.t]; });
  document.querySelectorAll('[data-label]').forEach(e => e.setAttribute('aria-label', t[e.dataset.label]));
  Object.values(PLACES).forEach(p => { p.row.lastChild.textContent = p[l]; });
  marks.forEach(m => { const s = m.e.firstChild; if (!m.place) return m.e.setAttribute('aria-label', t.poland);   // the shared point of the Polish towns carries no name
    s.textContent = m.place[l]; if (m.n > 1) s.append(' ', el('small', '', String(m.n))); });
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
  $('#cap').textContent = p?.by ? `${T[lang].by} ${p.by}` : ''; [...thumbs.children].forEach((b, j) => b.setAttribute('aria-current', j === n));
}
pic.addEventListener('scroll', mark, { passive: true });
function fill(i) {
  const w = WORKS[i], d = w[lang], many = w.photos.length > 1;
  $('#wname').textContent = d.name; $('#wplace').textContent = d.place;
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
  stay(); clearTimeout(wait); wish = null; target = ''; go(home(w.p)); stage?.dive(w.p); stage?.light(w.p);
  if (location.hash !== '#' + w.id) history.replaceState(null, '', '#' + w.id);
  clearTimeout(timer);
  timer = setTimeout(() => { fill(i); if (!box.open) { box.showModal(); mark(); } }, first && stage && !still ? 850 : 0);
}
box.addEventListener('close', () => { const w = WORKS[open]; open = -1; stage?.light(''); go('world'); history.replaceState(null, '', '#works'); quiet = true; PLACES[w.p].row.focus({ preventScroll: true }); quiet = false; });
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
  const { start } = await import('./threads.js?v=13');
  stage = start({ canvas: $('#stage'), phiSlot: $('#phi'), mapSlot: map, works, about: $('#about') });
  document.documentElement.classList.add('webgl'); stage.paint(LINE);
  // test version only: three ways for the big Phi to become the small one; drop this block and #pass after Marta's choice
  const pass = $('#pass'); let run = 0;
  const choose = (n, play) => {
    stage.pass(n); [...pass.querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-pressed', i + 1 === n));
    if (!play || still) return;
    const end = map.getBoundingClientRect().bottom + scrollY - innerHeight, begin = works.getBoundingClientRect().top + scrollY - innerHeight * .95, mine = ++run; let t0;
    const html = document.documentElement; html.style.scrollBehavior = 'auto'; scrollTo(0, begin);
    const tick = now => { t0 ??= now; if (mine !== run) return; const k = Math.min(Math.max(now - t0 - 900, 0) / 4200, 1); scrollTo(0, begin + (end - begin) * k * k * (3 - 2 * k)); if (k < 1) requestAnimationFrame(tick); else html.style.scrollBehavior = ''; };
    requestAnimationFrame(tick);
  };
  for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, () => { run++; document.documentElement.style.scrollBehavior = ''; }, { passive: true });
  [1, 2, 3].forEach(n => { const b = el('button', '', String(n)); b.setAttribute('aria-label', `Przejście ${n}`); b.onclick = () => choose(n, true); pass.append(b); });
  choose(Math.min(Math.max(+new URLSearchParams(location.search).get('przejscie') || 1, 1), 3));
  stage.onFrame = ({ ready, zoom, shade, project }) => {
    works.classList.toggle('zoomed', zoom > 1.3);
    labels.style.opacity = open > -1 ? 0 : ready; labels.inert = ready < .6 || open > -1;
    shadow.style.transform = `translate(${shade[0]}px,${shade[1]}px)`;
    if (ready > .01) for (const m of marks) {
      let on = m.level === level || (level === 'poland' && m.id);   // in the view of Poland the lines abroad end at their points too
      if (on) { const [x, y] = m.xy = project(m.at); on = x > -70 && y > 24 && x < map.clientWidth + 70 && y < map.clientHeight + 40; m.e.style.transform = `translate(${x}px,${y}px)`; }
      m.e.classList.toggle('on', on); m.e.classList.toggle('hot', on && m.id === target);
    }
  };
} catch (err) { console.warn('3D view unavailable, showing the list only', err); }
route();

import { WORKS, PLACES, T } from './content.js?v=21';
const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
let lang = 'en'; try { lang = localStorage.getItem('lang') === 'pl' ? 'pl' : 'en'; } catch {}
const thumb = p => Object.assign(el('img'), { src: `photos/${p.f}-s.webp`, alt: '', width: 72, height: 54 });
let level = 'world', stage = null, open = -1;

// ---------- the list (one round picture per place) and the points on the map
const places = Object.entries(PLACES), half = Math.ceil(places.length / 2), west = places.map(([, p]) => p).sort((a, b) => a.at[0] - b.at[0]).slice(0, half);   // the western half stands left of the map, the eastern half right
const labels = $('#labels'), marks = [], shadow = $('#shade');
for (const [id, place] of places.sort(([, a], [, b]) => b.at[1] - a.at[1])) {   // from north to south
  const mine = WORKS.map((w, i) => [w, i]).filter(([w]) => w.p === id), lead = mine.find(([w]) => w.photos[0])[0];
  const b = el('button', 'row'), li = el('li'); b.append(thumb(lead.photos[0]), el('span', 'name'));
  b.onclick = () => show(mine[0][1]); hover(b, id); place.row = b; li.append(b); $(west.includes(place) ? '#west' : '#east').append(li);
  const m = el('button', 'mark'); m.onclick = e => touch ? tap(e) : show(mine[0][1]); m.tabIndex = -1;
  labels.append(m);
  marks.push({ e: m, id, at: place.at, level: place.pl_ ? 'poland' : 'world', place });
}
const pl = el('button', 'mark'); pl.onclick = () => go('poland'); pl.tabIndex = -1; labels.append(pl);
marks.push({ e: pl, at: [19.2, 51.6], level: 'world' });
const back = $('#world'); back.onclick = () => go('world');
const home = id => PLACES[id].pl_ ? 'poland' : 'world';
function hover(b, id) {
  const on = () => { if (!quiet) near(id); };
  b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') on(); }); b.addEventListener('focus', on);
  b.addEventListener('pointerleave', () => away(700)); b.addEventListener('blur', () => away(180));
}
function go(l) { level = l; stage?.look(l); back.hidden = l === 'world'; }

// Pointing at a place brings the map closer, pointing away sends it back to the whole world.
const touch = matchMedia('(hover: none)').matches;
let quiet = false, leaving = 0, settled = 0, wait = 0, tidy = 0, wish = null, target = '', last = [0, 0];
const map = $('#map'), works = $('#works');
function stay() { clearTimeout(leaving); leaving = 0; }
function away(ms) { if (!leaving && open < 0) leaving = setTimeout(() => { leaving = 0; target = ''; stage?.light(''); fold(); go('world'); }, ms); }
function near(id, pin) {
  stay(); if (open > -1) return; if (pin) gather(id, pin); else if (swarm?.id !== id) fold();
  if (target === id) return;
  if (level !== home(id) || !target) settled = performance.now() + 700;
  target = id; level = home(id); back.hidden = true; stage?.light(id); stage?.near(id, pin);
}
// Pointing at a point on the map: the pictures of its works fly up from the list and settle in rings around it.
let swarm = null;
function seats(n, [x, y], size, turn) {                              // places around the point that stay inside the map
  const b = map.getBoundingClientRect(), half = size / 2 + 3, top = Math.max(0, 64 - b.top), low = Math.min(b.height + 10, innerHeight - b.top);
  const fits = ([u, v]) => x + u > half && x + u < b.width - half && y + v > top + half && y + v < low - half, got = [];
  for (let r = size * .95 + 26; got.length < n && r < 900; r += size + 8) {
    const room = Math.floor(Math.PI * 2 * r / (size + 8)), ring = k => Array.from({ length: k }, (_, i) => { const a = i / k * Math.PI * 2 + (turn ? 1 : -1) * Math.PI / 2; return [Math.cos(a) * r, Math.sin(a) * r]; });
    const left = n - got.length, even = ring(Math.min(left, room));
    if (even.every(fits)) { got.push(...even); continue; }
    const free = ring(room * 2).filter(fits), apart = [];        // near an edge: only the part of the ring that fits
    for (const s of free) if (apart.every(t => Math.hypot(s[0] - t[0], s[1] - t[1]) > size + 4)) apart.push(s);
    got.push(...(apart.length > left ? Array.from({ length: left }, (_, i) => apart[Math.floor((i + .5) * apart.length / left)]) : apart));
  }
  return got;
}
function gather(id, pin) {
  if (swarm?.id === id) return; fold();
  const mine = WORKS.map((w, i) => [w, i]).filter(([w]) => w.p === id), size = innerWidth < 821 ? 46 : mine.length > 8 ? 44 : 62;
  const box = el('div', 'swarm'), row = PLACES[id].row, r = row.firstChild.getBoundingClientRect(), b = map.getBoundingClientRect();
  const from = `translate(${r.left + r.width / 2 - b.left - pin[0]}px,${r.top + r.height / 2 - b.top - pin[1]}px) scale(${r.width / size})`, spots = seats(mine.length, pin, size, pin[1] < map.clientHeight * .62 && Math.abs(PLACES[id].at[0] - 18.65) < 2);   // right under the Phi the first picture goes below the point
  box.style.setProperty('--size', size + 'px'); box.style.transform = `translate(${pin[0]}px,${pin[1]}px)`;
  const pics = mine.map(([w, i], k) => {
    const f = el('button', 'fly'); f.append(w.photos[0] ? thumb(w.photos[0]) : el('span', 'none', w[lang].name)); f.tabIndex = -1; f.setAttribute('aria-label', w[lang].name);
    f.onclick = () => show(i); f.style.transform = from; f.style.transitionDelay = k * Math.min(45, 500 / mine.length) + 'ms'; box.append(f); return f;
  });
  map.append(box); box.offsetWidth; pics.forEach((f, k) => { f.style.transform = `translate(${spots[k][0]}px,${spots[k][1]}px)`; f.style.opacity = 1; });
  row.classList.add('gone'); swarm = { id, box, pics, from, reach: Math.max(...spots.map(s => Math.hypot(...s))) + size / 2 + 14 };
}
function fold() {                                              // and back up to the list
  if (!swarm) return; const { id, box, pics, from } = swarm; swarm = null; box.inert = true;
  pics.forEach(f => { f.style.transitionDelay = '0ms'; f.style.transform = from; f.style.opacity = 0; });
  PLACES[id].row.classList.remove('gone'); setTimeout(() => box.remove(), 650);
}
function tap(e) {                                              // on a touch screen: the nearest point, however close its neighbours are
  const b = map.getBoundingClientRect(), far = m => Math.hypot(m.xy[0] - e.clientX + b.left, m.xy[1] - e.clientY + b.top);
  const m = marks.filter(m => m.e.classList.contains('on')).sort((p, q) => far(p) - far(q))[0];
  if (!m.id) go('poland'); else if (swarm?.id === m.id) show(WORKS.findIndex(w => w.p === m.id)); else near(m.id, m.xy);
}
map.addEventListener('click', e => { if (touch && swarm && !e.target.closest('button')) away(0); });

// On the map the marks move while it zooms, so only real pointer movement counts, and there is some slack around the marks.
map.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || Math.hypot(e.clientX - last[0], e.clientY - last[1]) < 2) return;
  last = [e.clientX, e.clientY];
  if (e.target.closest('.fly')) { clearTimeout(wait); wish = null; return stay(); }
  const b = map.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, dist = m => m.xy ? Math.hypot(m.xy[0] - x, m.xy[1] - y) : 1e9;
  const shown = marks.filter(m => m.e.classList.contains('on')).sort((p, q) => dist(p) - dist(q));
  const hit = dist(shown[0] ?? {}) < 16 ? shown[0] : shown.find(m => m.e.contains(e.target));
  if (target && performance.now() < settled && hit?.id !== target) return stay();   // still flying: neighbours slide under the pointer
  if (hit !== wish) { wish = hit; clearTimeout(wait); if (hit) wait = setTimeout(() => {   // a short rest on a mark, so crossing one on the way does nothing
    if (hit.id) near(hit.id, hit.xy); else if (target !== 'poland') { stay(); fold(); target = 'poland'; settled = performance.now() + 900; go('poland'); }
  }, 120); }
  if (hit) return stay();
  if (!target) return;
  // the map stays close while the pointer travels over it, so another place can be reached; only its rim sends it back to the world
  const rim = x < 60 || x > b.width - 60 || y < 20 || y > b.height - 24;
  if (rim && dist(shown[0] ?? {}) > 45) away(400); else stay();
  const left = swarm && home(swarm.id) === 'poland' && dist(marks.find(m => m.id === swarm.id)) > swarm.reach;
  if (!left) { clearTimeout(tidy); tidy = 0; }                 // in Poland the pictures go back up, so they don't cover the other towns
  else if (!tidy) tidy = setTimeout(() => { tidy = 0; if (!swarm) return; fold(); target = 'poland'; stage?.light(''); }, 300);
});
map.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { clearTimeout(wait); wish = null; away(700); } });

// ---------- language
function speak(l) {
  lang = l; const t = T[l]; document.documentElement.lang = l;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t[e.dataset.t]; });
  document.querySelectorAll('[data-label]').forEach(e => e.setAttribute('aria-label', t[e.dataset.label]));
  Object.values(PLACES).forEach(p => { p.row.lastChild.textContent = p[l]; });
  marks.forEach(m => m.e.setAttribute('aria-label', m.place ? m.place[l] : t.poland));   // on the map only points: the names stand by the pictures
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
  stay(); clearTimeout(wait); wish = null; target = ''; fold(); go(home(w.p)); stage?.dive(w.p); stage?.light(w.p);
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
  const { start } = await import('./threads.js?v=29');
  stage = start({ canvas: $('#stage'), phiSlot: $('#phi'), mapSlot: map, works, about: $('#about'), story: $('#story') });
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('webgl')));   // after the first picture is drawn
  stage.onFrame = ({ ready, zoom, shade, project }) => {
    works.classList.toggle('zoomed', zoom > 1.3);
    labels.style.opacity = open > -1 ? 0 : ready; labels.inert = ready < .6 || open > -1;
    shadow.style.transform = `translate(${shade[0]}px,${shade[1]}px)`; shadow.style.visibility = shade[2] > 0 ? '' : 'hidden';
    if (swarm && ready < .5) { fold(); target = ''; stage.light(''); go('world'); }
    if (ready > .01) for (const m of marks) {
      let on = m.level === level || (level === 'poland' && !!m.id);   // in the view of Poland the lines abroad end at their points too
      if (on) { const [x, y] = m.xy = project(m.at); on = x > -70 && y > 24 && x < map.clientWidth + 70 && y < map.clientHeight - 10; m.e.style.transform = `translate(${x}px,${y}px)`; }
      m.e.classList.toggle('on', on); const hot = on && !!m.id && m.id === target; m.e.classList.toggle('hot', hot); m.place?.row.classList.toggle('hot', hot);
    }
    const m = swarm && marks.find(x => x.id === swarm.id); if (m?.xy) swarm.box.style.transform = `translate(${m.xy[0]}px,${m.xy[1]}px)`;
  };
} catch (err) { document.documentElement.classList.add('no3d'); console.warn('3D view unavailable, showing the list only', err); }
route();

// ---------- the name and the line under it breathe: a soft wave of weight and light runs through the letters
document.querySelectorAll('.hold .ch').forEach((c, i) => c.style.setProperty('--i', i));

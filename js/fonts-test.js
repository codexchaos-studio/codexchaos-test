// TEST ONLY: switch between the candidate type sets (0 = the present one). ?czcionki=N opens a set directly.
const NAMES = ['Obecna: Commissioner', 'Instrument Serif + Instrument Sans', 'Cormorant + Hanken Grotesk', 'Marcellus + Figtree', 'Grenze Gotisch + Host Grotesk', 'Zalando Sans Expanded + Zalando Sans', 'Megrim + Geist'];
const DRAWN = { 1: '400 200px "Instrument Serif"', 2: '300 200px Cormorant', 3: '400 200px Marcellus', 4: '200 200px "Grenze Gotisch"', 5: '200 200px "Zalando Sans Expanded"', 6: '400 200px Megrim' };   // these have no Greek of their own
const root = document.documentElement, parts = [...document.querySelectorAll('.title .l, .title .r, .brand')].map(e => [e, e.innerHTML]);
const sign = (kind, m) => {                                      // measured on the O itself, so the thread always runs through its middle
  const em = v => (v / 200).toFixed(4) + 'em', l = -m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent, w = r - l, h = a + d;
  const v = kind === 'Θ' ? [em(l + w * .29), `calc(${em(a - h / 2)} - var(--hair) / 2)`, em(w * .42), 'var(--hair)'] : [`calc(${em(l + w / 2)} - var(--hair) / 2)`, em(-d - 13), 'var(--hair)', em(h + 26)];
  return `<s><i style="--x:${v[0]};--y:${v[1]};--w:${v[2]};--h:${v[3]}"></i>O</s>`;
};
let now = 0;
async function set(n) {
  now = n; buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === n)); try { sessionStorage.setItem('type', n); } catch {}
  let m = null;
  if (DRAWN[n]) { await document.fonts.load(DRAWN[n], 'O'); if (now !== n) return; const c = document.createElement('canvas').getContext('2d'); c.font = DRAWN[n]; m = c.measureText('O'); }
  root.dataset.type = n; parts.forEach(([e, html]) => { e.innerHTML = m ? html.replace(/[ΘΦ]/g, k => sign(k, m)) : html; });
}
const box = Object.assign(document.createElement('div'), { id: 'types' }); box.append(Object.assign(document.createElement('span'), { textContent: 'Czcionki' }));
const buttons = NAMES.map((name, i) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: i, title: name }); b.setAttribute('aria-label', `Zestaw ${i}: ${name}`); b.onclick = () => set(i); box.append(b); return b; });
document.body.append(box);
let n = new URLSearchParams(location.search).get('czcionki'); try { n ??= sessionStorage.getItem('type'); } catch {}
set(NAMES[n] ? +n : 0);

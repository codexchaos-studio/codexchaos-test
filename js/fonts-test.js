// TEST ONLY: switch between the candidate type sets (0 = the present one). ?czcionki=N opens a set directly.
const NAMES = ['Obecna: Commissioner', 'Noto Serif Display + Commissioner', 'Ysabeau + EB Garamond', 'Advent Pro + Sofia Sans', 'Jura + Inter Tight', 'Alegreya Sans'];
const box = Object.assign(document.createElement('div'), { id: 'types' }); box.append(Object.assign(document.createElement('span'), { textContent: 'Czcionki' }));
const set = n => { document.documentElement.dataset.type = n; buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === n)); try { sessionStorage.setItem('type', n); } catch {} };
const buttons = NAMES.map((name, i) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: i, title: name }); b.setAttribute('aria-label', `Zestaw ${i}: ${name}`); b.onclick = () => set(i); box.append(b); return b; });
document.body.append(box);
let n = new URLSearchParams(location.search).get('czcionki'); try { n ??= sessionStorage.getItem('type'); } catch {}
set(NAMES[n] ? +n : 0);

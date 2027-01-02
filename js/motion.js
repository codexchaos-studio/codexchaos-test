// Words and pictures in motion (GSAP). Letters fall into chaos and come back as code; without GSAP or with reduced motion everything simply stands still.
const { gsap, ScrollTrigger, ScrambleTextPlugin, SplitText } = window;
const live = new Set();                                        // what is playing now, so that a change of language can finish it first
const play = (e, tween) => { live.add(tween); tween.eventCallback('onComplete', () => { live.delete(tween); e.done?.(); }); return tween; };
const finish = () => { [...live].forEach(t => t.progress(1)); document.querySelectorAll('.step h2, .step p').forEach(plain); };
const plain = e => { const cs = e.querySelectorAll('.c'); if (!cs.length) return; cs.forEach(c => { gsap.killTweensOf(c); c.textContent = c.dataset.c; }); e.textContent = e.textContent; };   // one piece of text again

if (gsap && ScrollTrigger && ScrambleTextPlugin && SplitText && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  gsap.registerPlugin(ScrollTrigger, ScrambleTextPlugin, SplitText);
  document.getElementById('lang').addEventListener('click', finish, true);

  // ---------- the name: each letter keeps its place while it looks for itself
  const letters = [...document.querySelectorAll('.title .ch')].map(box => {
    const old = [...box.childNodes].find(n => n.nodeType === 3), g = document.createElement('span'); g.className = 'glyph'; g.textContent = old.data; old.replaceWith(g);
    return { box, g, text: g.textContent, busy: false };
  });
  const loosen = (l, duration, delay = 0) => {
    if (l.busy) return; l.busy = true;
    gsap.set(l.g, { display: 'inline-block', width: l.g.getBoundingClientRect().width, textAlign: 'center', whiteSpace: 'nowrap' });
    gsap.to(l.g, { duration, delay, ease: 'none', scrambleText: { text: l.text, chars: 'CODEXHA/|+', speed: .32 }, onComplete() { l.busy = false; l.g.textContent = l.text; gsap.set(l.g, { clearProps: 'all' }); } });
  };
  const words = [...document.querySelectorAll('.under .ch')];
  document.fonts.ready.then(() => {
    letters.forEach((l, i) => loosen(l, .7 + i * .13));
    gsap.from(words, { opacity: 0, y: 14, duration: 1, ease: 'power3.out', stagger: .14, delay: .9 });
    ScrollTrigger.refresh();
  });
  letters.forEach(l => l.box.addEventListener('pointerenter', () => loosen(l, .55)));

  // ---------- headings and texts
  const tell = (e, delay = 0) => {
    if ([...live].some(t => t.owner === e)) return;
    plain(e); const text = e.textContent; let t;
    if (e.matches('h2') && text.length < 24) { if (e.offsetHeight < 1.5 * parseFloat(getComputedStyle(e).lineHeight)) e.style.whiteSpace = 'nowrap'; t = play({ done: () => { e.style.whiteSpace = ''; } }, gsap.to(e, { duration: .9, delay, ease: 'none', scrambleText: { text, chars: 'lowerCase', speed: .4, revealDelay: .15 } })); }
    else { const s = SplitText.create(e, { type: 'lines', mask: 'lines' }); t = play({ done: () => s.revert() }, gsap.from(s.lines, { yPercent: 110, duration: .9, delay, ease: 'power3.out', stagger: .09 })); }
    t.owner = e;
  };
  document.querySelectorAll('.step').forEach(step => { if (!step.querySelector('h2')) return;   // the text arrives together with its shape, from above and from below
    const go = () => { tell(step.querySelector('h2')); tell(step.querySelector('p'), .15); };
    ScrollTrigger.create({ trigger: step, start: () => `top ${innerWidth < 821 ? 62 : 42}%`, end: () => `bottom ${innerWidth < 821 ? 78 : 58}%`, onEnter: go, onEnterBack: go });
  });
  // ---------- under the pointer the letters of these texts lose and find themselves, like in the name
  const cut = e => e.replaceChildren(...e.textContent.split(/(\s+)/).map(w => {
    if (!w.trim()) return w;
    const word = document.createElement('span'); word.style.whiteSpace = 'nowrap';
    word.append(...[...w].map(x => { const c = document.createElement('span'); c.className = 'c'; c.textContent = c.dataset.c = x; return c; })); return word;
  }));
  const stir = (c, delay = 0) => {
    if (!c || c.busy) return; c.busy = true; const x = c.dataset.c;
    gsap.set(c, { display: 'inline-block', width: c.getBoundingClientRect().width, textAlign: 'center' });
    gsap.to(c, { duration: .6, delay, ease: 'none', scrambleText: { text: x, chars: /[iljłtfr.,;:'|!()-]/.test(x) ? 'iltj/|' : x === x.toUpperCase() ? 'CODEXHA+' : 'codexhasne', speed: .32 }, onComplete() { c.busy = false; c.textContent = x; gsap.set(c, { clearProps: 'all' }); } });
  };
  document.querySelectorAll('.step > div').forEach(box => box.addEventListener('pointermove', ev => {
    const e = ev.target.closest('h2, p'); if (!e || [...live].some(t => t.owner === e)) return;
    if (!e.querySelector('.c')) cut(e);
    const c = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.c'); if (!c || c === box.last) return; box.last = c;
    stir(c); if (e.matches('p')) { stir(c.previousElementSibling, .06); stir(c.nextElementSibling, .06); }   // small letters answer in threes, to be seen
  }));
  ScrollTrigger.create({ trigger: '#worksH', start: 'top 88%', once: true, onEnter: () => tell(document.getElementById('worksH')) });

  // ---------- the round pictures gather on both sides of the map, from the edges inwards
  document.querySelectorAll('.side').forEach(side => {
    const from = side.id === 'west' ? -1 : 1;
    gsap.from(side.children, { opacity: 0, scale: .55, x: 46 * from, duration: .9, ease: 'power3.out', clearProps: 'all', stagger: { amount: .7, from: from < 0 ? 'start' : 'end' }, scrollTrigger: { trigger: side, start: 'top 80%', once: true } });
  });
  document.querySelectorAll('#about h2, #about p, #about h3, #about li').forEach(e => ScrollTrigger.create({ trigger: e, start: 'top 94%', once: true, onEnter: () => tell(e) }));
}

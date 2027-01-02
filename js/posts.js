// Language switch and the large view of photos. Without JavaScript the pages still read in Polish and the photos open as files.
(() => {
  const root = document.documentElement, $ = s => document.querySelector(s), pics = [...document.querySelectorAll('article img')];
  pics.forEach(i => { i.dataset.pl = i.alt; });
  const speak = l => { root.lang = l; pics.forEach(i => { i.alt = i.dataset[l] || i.dataset.pl; }); };
  speak(root.lang);
  $('#lang').onclick = () => { const l = root.lang === 'pl' ? 'en' : 'pl'; try { localStorage.setItem('lang', l); } catch {} speak(l); };
  const big = $('#big'); if (!big) return;
  const view = big.querySelector('img'); let at = 0;
  const show = n => { at = (n + pics.length) % pics.length; view.src = pics[at].parentNode.href; view.alt = pics[at].alt; };
  pics.forEach((i, n) => i.parentNode.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); show(n); big.showModal(); }));
  $('#prev').onclick = () => show(at - 1); $('#next').onclick = () => show(at + 1); $('#shut').onclick = () => big.close();
  big.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  big.addEventListener('close', () => pics[at].parentNode.focus());
})();

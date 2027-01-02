#!/usr/bin/env python3
"""The "Posty" section: one plain HTML page per post (Facebook reads no JavaScript) and a list of them.

  python3 tools/posts.py add FOLDER     take in a prepared post: FOLDER/post.json + its photos -> posty/<slug>/
  python3 tools/posts.py build          write all pages of this site again (the address comes from CNAME)

posty/<slug>/post.json holds the texts. On the real site only posts already published on Facebook may be there.
"""
import html, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, 'posty')
HOST = open(os.path.join(ROOT, 'CNAME')).read().strip(); TEST = HOST.startswith('test.')
E = lambda s: html.escape(s or '', quote=True)
NAME = 'C<span class="sign theta"><i></i>O</span>DE<b>x</b>CHA<span class="sign phi"><i></i>O</span>S'
MONTHS = {'pl': 'stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split(),
          'en': 'January February March April May June July August September October November December'.split()}


def add(src):
    from PIL import Image, ImageOps
    slug = os.path.basename(os.path.normpath(src)); assert re.fullmatch(r'[a-z0-9-]+', slug), slug
    post = json.load(open(os.path.join(src, 'post.json'), encoding='utf-8')); dst = os.path.join(OUT, slug); os.makedirs(dst, exist_ok=True)
    assert 'podolsk' not in json.dumps(post, ensure_ascii=False).lower(), 'no such name on the site'
    for f in os.listdir(dst): os.remove(os.path.join(dst, f))
    for n, p in enumerate(post['zdjecia'], 1):
        im = ImageOps.exif_transpose(Image.open(os.path.join(src, p['plik']))).convert('RGB')
        big = im.copy(); big.thumbnail((2000, 2000)); big.save(f'{dst}/{n:02}.webp', quality=84, method=6)
        small = im.copy(); small.thumbnail((1000, 1000)); small.save(f'{dst}/{n:02}-s.webp', quality=80, method=6)
        p.update(plik=f'{n:02}', w=big.width, h=big.height)
        if n == 1: ImageOps.fit(im, (1200, 630), centering=(.5, .5)).save(f'{dst}/og.jpg', quality=88)
    json.dump(post, open(f'{dst}/post.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(slug, len(post['zdjecia']), 'photos')


def two(tag, pl, en, cls=''):
    """the same element in both languages; css shows the one of <html lang>"""
    return ''.join(f'<{tag} class="{(cls + " " + l).strip()}" lang="{l}">{t}</{tag}>' for l, t in (('pl', pl), ('en', en)) if t)


def day(iso, lang): y, m, d = iso.split('-'); return f'{int(d)} {MONTHS[lang][int(m) - 1]} {y}'


def page(up, path, title, desc, image, body, script=''):
    url = f'https://{HOST}/{path}'; robots = '<meta name="robots" content="noindex, nofollow">\n' if TEST else ''
    badge = '<span class="badge" style="align-self:center">TEST</span>' if TEST else ''
    nav = ''.join(f'<a href="{h}"{c}>{two("span", p, e)}</a>' for h, c, p, e in (
        (up + '#works', '', 'Realizacje', 'Works'), (up + '#about', '', 'O mnie', 'About'), (up + 'posty/', ' aria-current="page"', 'Posty', 'Posts'), (up + '#contact', '', 'Kontakt', 'Contact')))
    return f'''<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="utf-8">
<title>{"[TEST] " if TEST else ""}{E(title)} | CODExCHAOS</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="{E(desc)}">
{robots}<meta name="theme-color" content="#000000">
<link rel="canonical" href="{url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="CODExCHAOS">
<meta property="og:locale" content="pl_PL">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:image" content="https://{HOST}/{image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{up}phi.jpg">
<link rel="stylesheet" href="{up}css/site.css?v=24">
<link rel="stylesheet" href="{up}css/posts.css?v=1">
<script>(() => {{ let l; try {{ l = localStorage.getItem('lang'); if (!l) localStorage.setItem('lang', l = /^pl/i.test(navigator.language) ? 'pl' : 'en'); }} catch {{}} document.documentElement.lang = l === 'en' ? 'en' : 'pl'; }})()</script>
</head>
<body class="posts">
<header class="past">
  <a class="brand" href="{up}" translate="no" aria-label="CODExCHAOS">{NAME}</a>
  <nav>{nav}<button id="lang" type="button">{two("span", "EN", "PL")}</button>{badge}</nav>
</header>
<main>
{body}
</main>
<footer><span translate="no">CODExCHAOS, Marta Basandowska (Lilith Di)</span><a href="https://www.facebook.com/profile.php?id=61572350517712">Facebook</a></footer>
<script src="{up}js/posts.js?v=1"></script>
</body>
</html>
'''


def build():
    posts = []
    for slug in sorted(os.listdir(OUT)) if os.path.isdir(OUT) else []:
        f = os.path.join(OUT, slug, 'post.json')
        if os.path.exists(f): posts.append((slug, json.load(open(f, encoding='utf-8'))))
    posts.sort(key=lambda x: x[1]['data'], reverse=True)
    for i, (slug, p) in enumerate(posts):
        pl, en = p['pl'], p['en']
        def fig(n, x):
            k = min(1, 1000 / max(x['w'], x['h'])); files = f'srcset="{x["plik"]}-s.webp {round(x["w"] * k)}w, {x["plik"]}.webp {x["w"]}w" sizes="(max-width: 820px) 100vw, {90 if n == 0 else "SIZE"}vw"'
            by = f'<figcaption>Fot. {E(x["fot"])}</figcaption>' if x.get('fot') else ''
            return (f'<figure style="--r:{x["w"] / x["h"]:.3f}"><a href="{x["plik"]}.webp"><img src="{x["plik"]}.webp" {files} width="{x["w"]}" height="{x["h"]}" '
                    f'alt="{E(x["pl"])}" data-en="{E(x.get("en"))}"{"" if n == 0 else " loading=lazy"}></a>{by}</figure>')
        # rows of photos with equal height: a row is full when its photos together are about three times as wide as high
        rows, row, wide = [], [], 0
        for n, x in list(enumerate(p['zdjecia']))[1:]:
            row.append((fig(n, x), x['w'] / x['h'])); wide += x['w'] / x['h']
            if wide >= 2.3: rows.append(row); row, wide = [], 0
        if row:
            if rows and len(row) == 1 and wide < 1.2: rows[-1] += row
            else: rows.append(row)
        rows = [[f.replace('SIZE', str(round(90 * r / sum(q for _, q in row)))) for f, r in row] for row in rows]
        near = []
        for j, a, b in ((i + 1, 'Poprzedni post', 'Previous post'), (i - 1, 'Następny post', 'Next post')):
            if 0 <= j < len(posts): s, q = posts[j]; near.append(f'<a href="../{s}/">{two("span", a, b, "what")}{two("span", E(q["pl"]["tytul"]), E(q["en"]["tytul"]), "to")}</a>')
        body = f'''<article>
  <div class="head">
    <h1>{two("span", E(pl["tytul"]), E(en["tytul"]))}</h1>
    <p class="where">{two("span", E(pl["miejsce"]), E(en["miejsce"]))}</p>
  </div>
  <div class="first">{fig(0, p["zdjecia"][0])}</div>
  <div class="text">
    {two("div", "".join(f"<p>{E(t)}</p>" for t in pl["tekst"]), "".join(f"<p>{E(t)}</p>" for t in en["tekst"]))}
    {f'<p class="credit" translate="no">{E(p["podpis"])}</p>' if p.get("podpis") else ""}
  </div>
  <div class="photos">{"".join(f'<div class="line">{"".join(r)}</div>' for r in rows)}</div>
</article>
{f'<nav class="near">{"".join(near)}</nav>' if near else ""}
<dialog id="big"><button id="shut" type="button">{two("span", "Zamknij", "Close")}</button><img alt=""><div class="steps"><button id="prev" type="button">{two("span", "Poprzednie", "Previous")}</button><button id="next" type="button">{two("span", "Następne", "Next")}</button></div></dialog>'''
        open(f'{OUT}/{slug}/index.html', 'w', encoding='utf-8').write(page('../../', f'posty/{slug}/', pl['tytul'], pl['zajawka'], f'posty/{slug}/og.jpg', body))
    cards = ''.join(f'''<li><a href="{s}/"><img src="{s}/01-s.webp" width="{p["zdjecia"][0]["w"]}" height="{p["zdjecia"][0]["h"]}" alt="">
  {two("span", E(p["pl"]["tytul"]), E(p["en"]["tytul"]), "name")}{two("span", E(p["pl"]["miejsce"]), E(p["en"]["miejsce"]), "where")}{two("span", day(p["data"], "pl"), day(p["data"], "en"), "date")}</a></li>''' for s, p in posts)
    if posts:
        body = f'<h1>{two("span", "Posty", "Posts")}</h1>\n<ul class="cards">{cards}</ul>'
        open(f'{OUT}/index.html', 'w', encoding='utf-8').write(page('../', 'posty/', 'Posty', 'Instalacje CODExCHAOS w zdjęciach.', f'posty/{posts[0][0]}/og.jpg', body))
    print(HOST, [s for s, _ in posts])


if __name__ == '__main__':
    add(sys.argv[2]) if sys.argv[1] == 'add' else None; build()

"""Copies this test site to ../codexchaos-site without the TEST marks.

  python3 tools/toprod.py [slug ...]   slugs = every post that may be public (approved by Marta, on its day); none = no Posts tab
"""
import re,shutil,os,glob,sys,subprocess
POSTS=sys.argv[1:]   # slugs of posts already approved for publishing
T=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; P=os.path.join(os.path.dirname(T.rstrip('/')),'codexchaos-site')+'/'
h=open(T+'index.html').read()
for a,b in [('[TEST] ',''),('<meta name="robots" content="noindex, nofollow">\n',''),('    <span class="badge" style="align-self:center">TEST</span>\n','')]:
    assert h.count(a)==1,a; h=h.replace(a,b)
if 'Miejsce na pierwszy opis' in open('js/content.js').read():   # placeholders never reach the real site: until Marta's texts are in, the logo changes shape without words
    h,n=re.subn(r'<h2 data-t="s\dh"></h2><p data-t="s\dp"></p>','',h); assert n==5,n; h=h.replace('<section id="story">','<section id="story" aria-hidden="true">')
if not POSTS: h=h.replace('    <a href="posty/" data-t="posts">Posts</a>\n','')
open(P+'index.html','w').write(h)
shutil.rmtree(P+'posty',ignore_errors=True); shutil.rmtree(P+'tools',ignore_errors=True)
if POSTS:
    shutil.copytree(T+'tools',P+'tools')
    for x in POSTS: shutil.copytree(T+'posty/'+x,P+'posty/'+x)
    subprocess.run(['python3',P+'tools/posts.py','build'],check=True)
for d in ('css','fonts','js'): shutil.rmtree(P+d,ignore_errors=True); shutil.copytree(T+d,P+d)
for f in ('og.jpg','phi.jpg'): shutil.copy(T+f,P+f)
used=set(re.findall(r"\bf: '([^']+)'",open(T+'js/content.js').read()))
shutil.rmtree(P+'photos',ignore_errors=True); os.mkdir(P+'photos')
for u in used:
    for s in ('','-s'): shutil.copy(T+f'photos/{u}{s}.webp',P+'photos/')
al={os.path.basename(f)[:-5].removesuffix('-s') for f in glob.glob(T+'photos/*.webp')}
print(len(used),'photos; not copied (unused):',sorted(al-used))
from PIL import Image
print('with EXIF:',[f for f in glob.glob(P+'photos/*') if Image.open(f).info.get('exif') or Image.open(f).info.get('xmp')])

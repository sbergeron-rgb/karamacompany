"""Post-build audit: run `npm run build` first, then `python scripts/audit.py`.

Checks every built page for broken internal links, house style violations
(dashes, middle dots, numbered lists, numbered headings), title and description
length, a single H1, and photo ids that are not in CONTENT-GUIDE.md.

Also checks the Markdown twins for AI agents: every HTML page has its .md twin
(and the other way round), each twin is clean, llms.txt only lists twins that
exist, and the page lists in middleware.js match the built site.
"""
import glob
import os
import re
import sys

pages = [p.replace(os.sep, '/') for p in glob.glob('dist/**/*.html', recursive=True)]
urls = set()
for p in pages:
    u = '/' + p[len('dist/'):]
    urls.add(u[: -len('index.html')] if u.endswith('index.html') else u)

guide = open('CONTENT-GUIDE.md', encoding='utf-8').read()
guide_ids = set(re.findall(r'^(\d{10,13}-[0-9a-f]+) \|', guide, re.M))

broken, style, unknown = [], [], set()
inbound = {u: 0 for u in urls}

for p in pages:
    html = open(p, encoding='utf-8').read()
    me = '/' + p[len('dist/'):].replace('index.html', '')
    for link in set(re.findall(r'href="(/[^"#?]*)', html)):
        if link.startswith('/_astro') or link.endswith(('.xml', '.svg', '.txt', '.ico', '.png', '.md')):
            continue
        if link not in urls:
            broken.append((me, link))
        elif link != me:
            inbound[link] += 1
    body = re.sub(r'<script.*?</script>|<style.*?</style>', '', html, flags=re.S)
    for ch, name in ((chr(0x2014), 'em dash'), (chr(0x2013), 'en dash'), (chr(0xB7), 'middle dot')):
        if ch in body:
            style.append((me, name, body.count(ch)))
    if re.search(r'<ol[ >]', body):
        style.append((me, 'ordered list', 1))
    for m in re.findall(r'<h[1-4][^>]*>\s*(\d[^<]{0,30})', body):
        style.append((me, 'heading starts with a number', m))
    title = re.search(r'<title>(.*?)</title>', html).group(1)
    desc = re.search(r'name="description" content="(.*?)"', html).group(1)
    if len(title) > 60:
        style.append((me, 'title over 60', len(title)))
    if 'content="noindex' not in html and not 110 <= len(desc) <= 155:
        style.append((me, 'description not between 110 and 155', len(desc)))
    if html.count('<h1') != 1:
        style.append((me, 'h1 count', html.count('<h1')))

for f in glob.glob('src/content/**/*.md', recursive=True):
    text = open(f, encoding='utf-8').read()
    ids = re.findall(r'photo-(\d{10,13}-[0-9a-f]+)', text) + re.findall(r'^  id: "?([0-9a-f-]+)"?', text, re.M)
    for i in ids:
        if i not in guide_ids:
            unknown.add((os.path.basename(f), i))

# Markdown twins (middleware.js serves them to AI agents)
SITE = 'https://karamacompany.com'
twin_problems = []
twin_files = [p.replace(os.sep, '/') for p in glob.glob('dist/**/*.md', recursive=True)]


def twin_of(url):
    return 'dist/index.md' if url == '/' else 'dist' + url.rstrip('/') + '.md'


html_urls = sorted(u for u in urls if u != '/404.html')
for u in html_urls:
    twin = twin_of(u)
    if not os.path.exists(twin):
        twin_problems.append((u, 'no Markdown twin', twin))
        continue
    md = open(twin, encoding='utf-8').read()
    if not md.startswith('---\ntitle: '):
        twin_problems.append((u, 'twin has no front matter'))
    if f'canonical: {SITE}{u}\n' not in md:
        twin_problems.append((u, 'twin canonical does not match the page'))
    prose = re.sub(r'^(`{3,}|~{3,}).*?^\1', '', md, flags=re.S | re.M)
    if len(re.findall(r'^# .+', prose, re.M)) != 1:
        twin_problems.append((u, 'twin h1 count', len(re.findall(r'^# .+', prose, re.M))))
    if not md.rstrip().endswith(f'Canonical HTML page: <{SITE}{u}>'):
        twin_problems.append((u, 'twin does not end with the canonical link'))
    for bad in ('undefined', '[object', 'NaN'):
        if bad in md:
            twin_problems.append((u, f'twin contains {bad}'))
    if re.search(r'\]\((/|#|\.)', md):
        twin_problems.append((u, 'twin has a relative link'))
    junk = [t for t in re.findall(r'<[a-zA-Z/!][^>]*>', md) if not t.startswith('<https://')]
    if junk:
        twin_problems.append((u, 'twin has HTML', junk[:3]))
    for ch, name in ((chr(0x2014), 'em dash'), (chr(0x2013), 'en dash'), (chr(0xB7), 'middle dot')):
        if ch in md:
            twin_problems.append((u, f'twin has an {name}' if name[0] == 'e' else f'twin has a {name}'))
    html = open(f'dist{u}index.html' if u.endswith('/') else f'dist{u}', encoding='utf-8').read()
    if 'content="noindex' not in html and f'<link rel="alternate" type="text/markdown" href="{SITE}{twin_of(u)[len("dist"):]}"' not in html:
        twin_problems.append((u, 'page does not link to its twin'))

for t in twin_files:
    u = '/' if t == 'dist/index.md' else t[len('dist'):-len('.md')] + '/'
    if u not in urls:
        twin_problems.append((t, 'twin without an HTML page'))

llms = open('dist/llms.txt', encoding='utf-8').read()
for link in re.findall(r'\]\(' + re.escape(SITE) + r'(/[^)\s]*\.md)\)', llms):
    if not os.path.exists('dist' + link):
        twin_problems.append(('llms.txt', 'lists a twin that does not exist', link))
llms_full = open('dist/llms-full.txt', encoding='utf-8').read()
for u in html_urls:
    if u.count('/') == 3 and f'canonical: {SITE}{u}\n' not in llms_full:
        twin_problems.append(('llms-full.txt', 'article missing', u))

# middleware.js keeps its own list of pages: it must match what was built
mw = open('middleware.js', encoding='utf-8').read()
mw_silos = set(re.findall(r"'([a-z0-9-]+)'", re.search(r'const SILOS = \[(.*?)\]', mw, re.S).group(1)))
mw_pages = set(re.findall(r"'([a-z0-9-]+)'", re.search(r'const PAGES = \[(.*?)\]', mw, re.S).group(1)))
built_silos = {u.split('/')[1] for u in html_urls if u.count('/') == 3}
built_pages = {u.split('/')[1] for u in html_urls if u.count('/') == 2} - built_silos
if mw_silos != built_silos:
    twin_problems.append(('middleware.js', 'SILOS differs from the built silos', sorted(mw_silos ^ built_silos)))
if mw_pages != built_pages:
    twin_problems.append(('middleware.js', 'PAGES differs from the built pages', sorted(mw_pages ^ built_pages)))

print('pages:', len(pages))
print('broken links:', broken)
print('style issues:', style)
print('photo ids not in the guide:', sorted(unknown))
print('markdown twins:', len(twin_files), '(pages:', len(html_urls), ')')
print('markdown twin problems:', twin_problems)
print('least linked pages:', sorted(inbound.items(), key=lambda x: x[1])[:6])
sys.exit(1 if broken or style or unknown or twin_problems else 0)

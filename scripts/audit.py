"""Post-build audit: run `npm run build` first, then `python scripts/audit.py`.

Checks every built page for broken internal links, house style violations
(dashes, middle dots, numbered lists, numbered headings), title and description
length, a single H1, and photo ids that are not in CONTENT-GUIDE.md.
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
        if link.startswith('/_astro') or link.endswith(('.xml', '.svg', '.txt', '.ico', '.png')):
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

print('pages:', len(pages))
print('broken links:', broken)
print('style issues:', style)
print('photo ids not in the guide:', sorted(unknown))
print('least linked pages:', sorted(inbound.items(), key=lambda x: x[1])[:6])
sys.exit(1 if broken or style or unknown else 0)

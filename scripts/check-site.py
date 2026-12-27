from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import json
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parent.parent
class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.links=[]; self.ids=set(); self.script=None; self.jsonld=[]; self.canonical=[]
    def handle_starttag(self, tag, pairs):
        a=dict(pairs)
        if 'id' in a: self.ids.add(a['id'])
        if tag in ('a','link','script','iframe'):
            link=a.get('href') or a.get('src')
            if link: self.links.append(link)
        if tag=='link' and a.get('rel')=='canonical': self.canonical.append(a.get('href'))
        if tag=='script' and a.get('type')=='application/ld+json': self.script=''
    def handle_data(self, text):
        if self.script is not None: self.script+=text
    def handle_endtag(self, tag):
        if tag=='script' and self.script is not None:
            self.jsonld.append(json.loads(self.script)); self.script=None

pages={}
redirects = {root/"about.html": "https://aka-vijay.github.io/about/", root/"privacy.html": "https://aka-vijay.github.io/privacy/", root/"tools"/"index.html": "https://aka-vijay.github.io/tools/"}
private_editors = {root/'tools'/name for name in ('audio-editor.html','workbench.html')}
for file in root.rglob('*.html'):
    html=file.read_text(encoding='utf-8')
    if '</head>' not in html: continue
    parser=Page(); parser.feed(html); pages[file]=parser
    if file in redirects:
        assert parser.canonical == [redirects[file]]
        assert 'content="0; url='+redirects[file]+'"' in html
        assert 'ads.js' not in html
        continue
    if file in private_editors:
        assert 'name="robots" content="noindex,nofollow"' in html
        assert "connect-src 'none'" in html and 'ads.js' not in html
        continue
    assert len(parser.canonical)==1, f'Canonical missing/duplicated: {file}'
for file, page in pages.items():
    for link in page.links:
        parsed=urlsplit(link)
        if parsed.scheme or parsed.netloc: continue
        target=(file.parent / unquote(parsed.path)).resolve() if parsed.path else file
        if target.is_dir(): target=target/'index.html'
        assert target.exists(), f'Broken link {file.name}: {link}'
        if parsed.fragment and target in pages:
            assert unquote(parsed.fragment) in pages[target].ids, f'Missing anchor {file.name}: {link}'
for editor in private_editors | set(redirects):
    del pages[editor]
urls=[n.text for n in ET.parse(root/'sitemap.xml').findall('.//{*}loc')]
assert len(urls)==len(set(urls))==len(pages)
assert set(urls)=={p.canonical[0] for p in pages.values()}
assert set(urls)==set((root/'sitemap.txt').read_text().splitlines())
print(f'PASS: {len(pages)} pages, local links/anchors, JSON-LD, canonicals and both sitemaps.')

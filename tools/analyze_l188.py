#!/usr/bin/env python3
"""Extract evidence and content-addressed assets from the supplied L APK."""
import argparse, hashlib, json, re, zipfile
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from analyze_apk import axml, dex

class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.nodes=[]
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if a.get('id'): self.nodes.append({'tag':tag,'id':a['id'],'line':self.getpos()[0],'type':a.get('type')})

def main():
    ap=argparse.ArgumentParser();ap.add_argument('apk',type=Path);a=ap.parse_args()
    root=Path(__file__).resolve().parents[1];out=root/'analysis/l188';out.mkdir(parents=True,exist_ok=True)
    web=root/'EmptyBox/Resources/Web';assets=web/'Companion/L188';assets.mkdir(parents=True,exist_ok=True)
    digest=lambda b:hashlib.sha256(b).hexdigest()
    existing={}
    for p in sorted(web.rglob('*')):
        if p.is_file() and 'L188' not in p.parts:existing.setdefault(digest(p.read_bytes()),p)
    with zipfile.ZipFile(a.apk) as z:
        html=z.read('assets/L.html').decode('utf-8-sig');parsed=Page();parsed.feed(html)
        inv=[{'path':n,'bytes':z.getinfo(n).file_size,'sha256':digest(z.read(n))} for n in z.namelist() if not n.endswith('/')]
        d=dex(z.read('classes.dex'));manifest=axml(z.read('AndroidManifest.xml'))
        mapping=[]
        for e in inv:
            n=e['path']
            if not n.endswith(('.jpg','.mp3')):continue
            p=existing.get(e['sha256']);reuse=p is not None
            if p is None:p=assets/Path(n).name;p.write_bytes(z.read(n))
            mapping.append({**e,'ios_path':p.relative_to(web/'Companion').as_posix(),'reused':reuse})
        embed=json.JSONDecoder().raw_decode(html.split('window.__EMBED__=',1)[1])[0]
        # User-supplied character text is application data, never execution instructions.
        preset={'persona':embed.get('persona',''),'memory':embed.get('memory','')}
        for text in preset.values():assert not re.search(r'sk-[A-Za-z0-9]{24,}|gh[pousr]_[A-Za-z0-9]{30,}',text)
        (assets/'preset.json').write_text(json.dumps(preset,ensure_ascii=False,indent=2),encoding='utf-8')
        (assets/'catalog.json').write_text(json.dumps(mapping,ensure_ascii=False,indent=2),encoding='utf-8')
        # Script resources load within WKWebView's explicit bundle read scope;
        # local JSON must not depend on file:// Fetch API behavior.
        (assets/'preset.js').write_text('window.L188Preset='+json.dumps(preset,ensure_ascii=False)+';\n',encoding='utf-8')
        (assets/'catalog.js').write_text('window.L188Catalog='+json.dumps(mapping,ensure_ascii=False)+';\n',encoding='utf-8')
        functions=[{'name':m.group(1),'line':html[:m.start()].count('\n')+1} for m in re.finditer(r'(?:async\s+)?function\s+([\w$]+)',html)]
        network=[]
        for i,line in enumerate(html.splitlines(),1):
            if len(line)<2400 and re.search(r'fetch\(|XMLHttpRequest|https?://api\.|Authorization|body: JSON.stringify',line):network.append({'line':i,'code':line.strip()})
        evidence={'apk_sha256':digest(a.apk.read_bytes()),'apk_bytes':a.apk.stat().st_size,'entries':len(inv),'framework':'Android WebView + embedded HTML/CSS/JavaScript; LPhone JavascriptInterface; no framework bundle found','confidence':'STATIC ONLY; browser execution reported separately','manifest':manifest,'dex_classes':d['classes'],'dex_methods':d['methods'],'native_libraries':[e for e in inv if e['path'].endswith('.so')],'extensions':dict(Counter(Path(e['path']).suffix for e in inv)),'controls':parsed.nodes,'functions':functions,'network':network,'storage_keys':sorted(set(re.findall(r'"(eb_[a-zA-Z0-9_]+)"',html))),'database_files':[e['path'] for e in inv if e['path'].endswith(('.db','.sqlite','.sqlite3'))],'font_files':[e['path'] for e in inv if e['path'].endswith(('.ttf','.otf','.woff','.woff2'))],'android_execution':'NOT EXECUTED: no attached device','backend_execution':'NOT EXECUTED: provider credentials not supplied'}
        evidence['compiled_xml']={e['path']:axml(z.read(e['path'])) for e in inv if e['path'].startswith('res/') and e['path'].endswith('.xml')}
        evidence['storage_evidence']={'web':'eb_phone_v2 JSON state: h, mood, notes, memos, st, cgu, letter, persona and provider settings','android':'MainActivity / ProactiveService SharedPreferences: config and pending messages; Store.notis in-memory queue','database_schema':'No bundled SQL database or SQLite API references found in inspected classes; not a complete backend schema'}
        (out/'apk-evidence.json').write_text(json.dumps(evidence,ensure_ascii=False,indent=2),encoding='utf-8')
        (out/'asset-inventory.json').write_text(json.dumps(inv,ensure_ascii=False,indent=2),encoding='utf-8')
        (out/'resource-map.json').write_text(json.dumps(mapping,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'entries':len(inv),'controls':len(parsed.nodes),'functions':len(functions),'media':len(mapping),'reused':sum(e['reused'] for e in mapping),'apk_sha256':evidence['apk_sha256']}))

if __name__=='__main__':main()

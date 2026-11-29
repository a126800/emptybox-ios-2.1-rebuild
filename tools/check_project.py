#!/usr/bin/env python3
import hashlib, json, plistlib, re, subprocess
from pathlib import Path

def main():
    root=Path(__file__).resolve().parents[1]; web=root/'EmptyBox/Resources/Web'
    report=json.loads((root/'analysis/port-diff.json').read_text(encoding='utf-8'))
    inv=json.loads((root/'analysis/asset-inventory.json').read_text(encoding='utf-8'))
    changed={e['path']:e['ios_sha256'] for e in report['changed']}; checked=0
    for item in inv:
        if not item['path'].startswith('assets/www/'): continue
        file=web/item['path'][11:]; actual=hashlib.sha256(file.read_bytes()).hexdigest()
        assert actual==changed.get(file.relative_to(root).as_posix(),item['sha256']), str(file)
        checked+=1
    index=(web/'index.html').read_text(encoding='utf-8')
    for ref in re.findall(r'(?:src|href)="([^"]+)"',index):
        if not ref.startswith(('http:','https:','#','data:')): assert (web/ref.split('?')[0]).is_file(), ref
    scripts=sorted(web.rglob('*.js'))+[root/'EmptyBox/Resources/ios-bridge.js']
    scripts.append(root/'EmptyBox/Resources/companion-adapter.js')
    scripts.append(root/'EmptyBox/Resources/companion-adapter.js')
    for file in scripts:
        r=subprocess.run(['node','--check',str(file)],capture_output=True,text=True); assert r.returncode==0,r.stderr
    info=plistlib.loads((root/'EmptyBox/Info.plist').read_bytes())
    assert plistlib.loads((root/'EmptyBox/Entitlements.plist').read_bytes())=={}
    assert info['UIRequiredDeviceCapabilities']==['arm64']
    assert info['BGTaskSchedulerPermittedIdentifiers']==['com.lily.emptybox.ios21.refresh']
    assert 'await window.NativeHttp.post' in (web/'js/ai.js').read_text(encoding='utf-8')
    assert len([p for p in web.rglob('*.webp') if 'Companion' not in p.relative_to(web).parts])==320
    assert len(list((web/'Companion').rglob('*.webp')))==209
    assert len(list((web/'Companion/bgm').glob('*.mp3')))==30
    l188=json.loads((web/'Companion/L188/catalog.json').read_text(encoding='utf-8'))
    for item in l188:
        p=web/'Companion'/item['ios_path']
        assert p.is_file() and hashlib.sha256(p.read_bytes()).hexdigest()==item['sha256'],str(p)
    assert len(l188)==53
    assert json.loads((web/'Companion/L188/catalog.js').read_text(encoding='utf-8').removeprefix('window.L188Catalog=').strip().removesuffix(';'))==l188
    assert (web/'Companion/L188/preset.js').is_file()
    assert (root/'EmptyBox/Resources/companion-adapter.js').exists()
    assert (root/'EmptyBox/Resources/companion-adapter.js').read_bytes()==(web/'Companion/ios-adapter.js').read_bytes()
    assert not re.search('阿白了个白白白|Lily19960831|douyin|btn-guard|guard-status',index)
    bridge=(root/'EmptyBox/Resources/ios-bridge.js').read_text(encoding='utf-8')
    app=(web/'js/app.js').read_text(encoding='utf-8')
    assert 'guardForceLock' not in bridge and 'showGuard' not in bridge
    assert 'guardNoteChat' not in app and 'openDouyin' not in app
    assert 'visualViewport.height' not in bridge
    assert 'LSApplicationQueriesSchemes' not in info
    for file in root.rglob('*'):
        if not file.is_file() or any(p in file.parts for p in ['.git','build','dist','node_modules']): continue
        if file.suffix in ['.js','.swift','.java','.json','.html','.md','.yml']:
            text=file.read_text(encoding='utf-8-sig',errors='replace')
            assert not re.search(r'gh[pousr]_[A-Za-z0-9]{30,}|sk-[A-Za-z0-9]{24,}',text), 'Credential-like literal: '+str(file)
    result={'original_web_files_verified':checked,'byte_identical':report['byte_identical'],'changed_files':len(changed),'webp_images':320,'javascript_syntax_checks':len(scripts),'index_references_exist':True,'plist_and_entitlements':'PASS','credential_literal_scan':'PASS','iphone11_device_install':'NOT TESTED'}
    (root/'analysis/static-tests.json').write_text(json.dumps(result,indent=2),encoding='utf-8'); print(json.dumps(result,indent=2))

if __name__=='__main__': main()

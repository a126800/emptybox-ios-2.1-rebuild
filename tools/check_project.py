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
    for asset in ['css/ludo.css','css/ludo-responsive.css','js/ludo-engine.js','js/ludo-store.js','js/ludo-view.js','js/ludo-entry.js']:
        assert (web/asset).is_file(), 'Missing Ludo asset: '+asset
    scripts=sorted(web.rglob('*.js'))+[root/'EmptyBox/Resources/ios-bridge.js']
    scripts.append(root/'EmptyBox/Resources/companion-adapter.js')
    scripts.append(root/'EmptyBox/Resources/netease-login.js')
    scripts.append(root/'EmptyBox/Resources/durable-storage.js')
    inline_checked=0
    for file in web.rglob('*.html'):
        for attributes,source in re.findall(r'<script\b([^>]*)>([\s\S]*?)</script\s*>',file.read_text(encoding='utf-8'),re.I):
            if re.search(r'\bsrc\s*=',attributes) or not source.strip() or re.search(r'type=["\x27](?:application/ld\+json|application/json|importmap)',attributes):continue
            r=subprocess.run(['node','--check'],input=source,capture_output=True,text=True,encoding='utf-8');assert r.returncode==0,str(file)+': '+r.stderr
            inline_checked+=1
    for file in scripts:
        r=subprocess.run(['node','--check',str(file)],capture_output=True,text=True); assert r.returncode==0,r.stderr
    assert (web/'Companion/ios-adapter.js').read_bytes()==(root/'EmptyBox/Resources/companion-adapter.js').read_bytes()
    assert (web/'js/unified-ui.js').is_file()
    assert not (web/'Companion/L188').exists()
    assert 'data-tab="moments"' not in (web/'Companion/index.html').read_text(encoding='utf-8')
    info=plistlib.loads((root/'EmptyBox/Info.plist').read_bytes())
    assert info['CFBundleDisplayName']=='空盒子.伴侣'
    icon=(root/'EmptyBox/Assets.xcassets/AppIcon.appiconset/AppIcon.png').read_bytes()
    assert icon.startswith(b'\x89PNG\r\n\x1a\n') and len(icon)>100000
    assert plistlib.loads((root/'EmptyBox/Entitlements.plist').read_bytes())=={}
    assert info['UIRequiredDeviceCapabilities']==['arm64']
    assert info['BGTaskSchedulerPermittedIdentifiers']==['com.lily.emptybox.ios21.refresh']
    assert 'await window.NativeHttp.post' in (web/'js/ai.js').read_text(encoding='utf-8')
    assert len([p for p in web.rglob('*.webp') if 'Companion' not in p.relative_to(web).parts and 'three-person' not in p.relative_to(web).parts])==320
    assert len(list((web/'assets/three-person').glob('*.webp')))==14
    assert len(list((web/'Companion').rglob('*.webp')))==209
    assert len(list((web/'Companion').rglob('*.mp3')))==30
    assert (root/'EmptyBox/Resources/companion-adapter.js').exists()
    assert not re.search('阿白了个白白白|Lily19960831|douyin|btn-guard|guard-status',index)
    bridge=(root/'EmptyBox/Resources/ios-bridge.js').read_text(encoding='utf-8')
    app=(web/'js/app.js').read_text(encoding='utf-8')
    assert 'guardForceLock' not in bridge and 'showGuard' not in bridge
    assert 'guardNoteChat' not in app and 'openDouyin' not in app
    assert 'visualViewport.height' not in bridge
    assert 'LSApplicationQueriesSchemes' not in info
    for file in root.rglob('*'):
        if not file.is_file() or any(p in file.parts for p in ['.git','build','dist','node_modules','.browser-tests']): continue
        if file.suffix in ['.js','.swift','.java','.json','.html','.md','.yml']:
            text=file.read_text(encoding='utf-8-sig',errors='replace')
            assert not re.search(r'gh[pousr]_[A-Za-z0-9]{30,}|sk-[A-Za-z0-9]{24,}',text), 'Credential-like literal: '+str(file)
    result={'original_web_files_verified':checked,'byte_identical':report['byte_identical'],'changed_files':len(changed),'webp_images':320,'javascript_syntax_checks':len(scripts),'inline_script_checks':inline_checked,'index_references_exist':True,'plist_and_entitlements':'PASS','credential_literal_scan':'PASS','iphone11_device_install':'NOT TESTED'}
    (root/'analysis/static-tests.json').write_text(json.dumps(result,indent=2),encoding='utf-8'); print(json.dumps(result,indent=2))

if __name__=='__main__': main()

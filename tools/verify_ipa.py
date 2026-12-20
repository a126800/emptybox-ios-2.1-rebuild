#!/usr/bin/env python3
import argparse, base64, hashlib, json, plistlib, struct, zipfile
from pathlib import Path

def verify(path):
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None, 'ZIP CRC failure'
        info=plistlib.loads(z.read('Payload/EmptyBox.app/Info.plist'))
        assert info['CFBundleDisplayName']=='空盒子.伴侣', 'Incorrect app name'
        assert info['CFBundleShortVersionString']=='2.2.2', 'Incorrect patch version'
        assert info['CFBundleVersion']=='33', 'Incorrect ludo build'
        assert 'Payload/EmptyBox.app/durable-storage.js' in z.namelist(), 'Native persistence adapter missing'
        assert info['CFBundleIdentifier']=='com.lily.emptybox.ios21', 'Save-data identity changed'
        assert info.get('CFBundleIcons'), 'Compiled icon missing'
        assert not any('/L188/' in n for n in z.namelist()), 'Removed 2.3 resources are still packaged'
        for asset in ['Web/js/conversation-clock.js','Web/js/speech-pipeline.js','Web/js/unified-ui.js','Web/js/home-card-videos.js','Web/css/home-card-videos.css','Web/assets/home-video/load.mp4','Web/assets/home-video/zuo.mp4','Web/assets/home-video/lin.mp4','Web/js/dialogue-tags.js','Web/css/unified.css','Web/Companion/ios-adapter.js','netease-login.js']:
            assert 'Payload/EmptyBox.app/'+asset in z.namelist(),asset+' missing'
        for asset in ['Web/js/three-person-content.js','Web/js/three-person-actors.js','Web/js/three-person-panels.js','Web/js/three-person-session.js','Web/js/three-person-store.js','Web/js/three-person-services.js','Web/js/three-person-backgrounds.js','Web/js/three-person-view.js','Web/css/three-person.css']:
            assert 'Payload/EmptyBox.app/'+asset in z.namelist(), asset+' missing'
        for asset in ['Web/js/ludo-engine.js','Web/js/ludo-store.js','Web/js/ludo-view.js','Web/js/ludo-entry.js','Web/css/ludo.css','Web/css/ludo-responsive.css']:
            assert 'Payload/EmptyBox.app/'+asset in z.namelist(), asset+' missing'
        assert sum('/assets/three-person/' in n and n.endswith('.webp') for n in z.namelist())==14
        companion=z.read('Payload/EmptyBox.app/Web/Companion/index.html').decode('utf-8')
        for asset in ['Web/js/persona-library.js','Web/js/persona-square.js','Web/css/persona-square.css','Web/data/persona-presets.js','Web/data/personas/load-otome-meta-v1.txt','Web/data/personas/zuo-rock-v1.txt','Web/data/personas/lin-artist-v1.txt']:
            assert 'Payload/EmptyBox.app/'+asset in z.namelist(), asset+' missing'
        catalog=z.read('Payload/EmptyBox.app/Web/data/persona-presets.js').decode('utf-8')
        presets=json.loads(catalog.split('=',1)[1].strip().removesuffix(';'))
        expected={'load-otome-meta-v1':['load'],'zuo-rock-v1':['zuo'],'lin-artist-v1':['lin']}
        assert len(presets)==3 and {p['id'] for p in presets}==set(expected), 'Popular persona catalog mismatch'
        for preset in presets:
            original=z.read('Payload/EmptyBox.app/Web/data/personas/'+preset['id']+'.txt').decode('utf-8').strip()
            assert preset['content']==original, preset['id']+' original text differs'
            assert preset['characters']==expected[preset['id']], preset['id']+' role mapping differs'
            assert preset['cover'].startswith('data:image/jpeg;base64,'), preset['id']+' cover missing'
            cover=base64.b64decode(preset['cover'].split(',',1)[1],validate=True)
            assert cover.startswith(bytes.fromhex('ffd8ff')) and cover.endswith(bytes.fromhex('ffd9')), preset['id']+' cover is not JPEG'
        assert 'persona-square-entry' in z.read('Payload/EmptyBox.app/Web/index.html').decode('utf-8'), 'Persona square entry missing'
        assert 'data-tab="moments"' not in companion and 'id="screen-moments"' not in companion, 'Removed Moments UI still packaged'
        assert 'neteaseLogin' in z.read('Payload/EmptyBox.app/Web/Companion/listen.html').decode('utf-8'), 'Music integration missing'
        assert 'listen-profile-request' in z.read('Payload/EmptyBox.app/Web/Companion/listen.html').decode('utf-8'), 'Listening profile handshake missing'
        assert '作者：川野  抖音号：83462624018 本软件为同人二创，无偿分享，禁止倒卖！！' in z.read('Payload/EmptyBox.app/Web/index.html').decode('utf-8'), 'Requested About text missing'
        about_html=z.read('Payload/EmptyBox.app/Web/index.html').decode('utf-8')
        assert '<p class="app-version">版本 2.2.2</p>' in about_html, 'About version label mismatch'
        assert '（构建' not in about_html and 'Load 会叫你 Lily，左见和林创会叫你川野。' not in about_html, 'Marked About text still present'
        assert '角色、立绘与剧情来自《Empty Box 空盒子》。' in about_html, 'Resource attribution changed'
        assert 'id="ob-name-load" placeholder="例如：me"' in about_html, 'Requested onboarding placeholder missing'
        assert z.read('Payload/EmptyBox.app/Web/Companion/ios-adapter.js')==z.read('Payload/EmptyBox.app/companion-adapter.js'), 'Bridge mirror mismatch'
        exe=z.read('Payload/EmptyBox.app/'+info['CFBundleExecutable'])
        magic,cpu,subtype,filetype,ncmds,size,flags,reserved=struct.unpack_from('<8I',exe)
        assert magic==0xfeedfacf and cpu==0x100000c, 'Not native arm64 Mach-O'
        assert filetype==2, 'Not an executable'
        offset=32; signature=False; minimum=None
        for _ in range(ncmds):
            cmd,cmdsize=struct.unpack_from('<II',exe,offset); assert cmdsize>=8
            if cmd==0x1d: signature=True
            if cmd==0x32:
                platform,minos=struct.unpack_from('<II',exe,offset+8)
                assert platform==2, 'Expected iOS device, not simulator'
                minimum=f'{minos>>16}.{(minos>>8)&255}.{minos&255}'
            offset+=cmdsize
        assert signature, 'Code signature missing'
        assert minimum and tuple(map(int,minimum.split('.'))) <= (16,6,0), 'Minimum iOS exceeds target'
        assert 'Payload/EmptyBox.app/Web/index.html' in z.namelist(), 'Web resources missing'
        assert 'Payload/EmptyBox.app/ios-bridge.js' in z.namelist(), 'iOS bridge missing'
        assert not any(n.endswith(('.dex','.so','.apk')) for n in z.namelist()), 'Android executable packaged as iOS'
        images=sum(n.endswith('.webp') for n in z.namelist()); assert images==543
        assert sum(n.endswith('.webp') and '/Companion/' not in n and '/assets/three-person/' not in n for n in z.namelist())==320
        assert 'Payload/EmptyBox.app/companion-adapter.js' in z.namelist()
    return {'ipa':path.name,'bytes':path.stat().st_size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'display_name':info['CFBundleDisplayName'],'version':info['CFBundleShortVersionString'],'build':info['CFBundleVersion'],'architecture':'arm64','platform':'iOS device','minimum_ios':minimum,'bundle_id':info['CFBundleIdentifier'],'webp_images':images,'signature_load_command':signature,'compiled_app_icon':True,'removed_23_resources_absent':True,'moments_ui_absent':True,'trollstore_device_install':'NOT TESTED','iphone11_ios16_6_runtime':'NOT TESTED'}

if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('ipa',type=Path); p.add_argument('--out',type=Path); a=p.parse_args()
    result=verify(a.ipa); text=json.dumps(result,indent=2,ensure_ascii=False)
    if a.out: a.out.write_text(text,encoding='utf-8')
    print(text)

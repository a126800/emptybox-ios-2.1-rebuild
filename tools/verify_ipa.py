#!/usr/bin/env python3
import argparse, hashlib, json, plistlib, struct, zipfile
from pathlib import Path

def verify(path):
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None, 'ZIP CRC failure'
        info=plistlib.loads(z.read('Payload/EmptyBox.app/Info.plist'))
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
        images=sum(n.endswith('.webp') for n in z.namelist()); assert images==529
        assert sum(n.endswith('.webp') and '/Companion/' not in n for n in z.namelist())==320
        assert 'Payload/EmptyBox.app/companion-adapter.js' in z.namelist()
        assert 'Payload/EmptyBox.app/Web/Companion/l188-features.js' in z.namelist()
        catalog=json.loads(z.read('Payload/EmptyBox.app/Web/Companion/L188/catalog.json'))
        assert json.loads(z.read('Payload/EmptyBox.app/Web/Companion/L188/catalog.js').decode('utf-8').removeprefix('window.L188Catalog=').strip().removesuffix(';'))==catalog
        assert 'Payload/EmptyBox.app/Web/Companion/L188/preset.js' in z.namelist()
        for item in catalog:
            data=z.read('Payload/EmptyBox.app/Web/Companion/'+item['ios_path'])
            assert hashlib.sha256(data).hexdigest()==item['sha256'],item['ios_path']
        assert len(catalog)==53
        assert info.get('NSSpeechRecognitionUsageDescription')
    return {'ipa':path.name,'bytes':path.stat().st_size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'architecture':'arm64','platform':'iOS device','minimum_ios':minimum,'bundle_id':info['CFBundleIdentifier'],'webp_images':images,'signature_load_command':signature,'trollstore_device_install':'NOT TESTED','iphone11_ios16_6_runtime':'NOT TESTED'}

if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('ipa',type=Path); p.add_argument('--out',type=Path); a=p.parse_args()
    result=verify(a.ipa); text=json.dumps(result,indent=2,ensure_ascii=False)
    if a.out: a.out.write_text(text,encoding='utf-8')
    print(text)

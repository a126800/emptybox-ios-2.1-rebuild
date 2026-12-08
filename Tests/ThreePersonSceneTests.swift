import XCTest
import WebKit
import UIKit
import AVFoundation
@testable import EmptyBox

final class ThreePersonSceneTests: XCTestCase {
    @MainActor func testSceneResourcesAndPrivateContextSeparation() async throws {
        let controller=WebViewController(ephemeral:true);controller.loadViewIfNeeded()
        var ready=false
        for _ in 0..<80 {
            if (try? await controller.webView.evaluateJavaScript("typeof window.ThreePersonScene==='object'")) as? Bool == true {ready=true;break}
            try await Task.sleep(nanoseconds:150_000_000)
        }
        XCTAssertTrue(ready);guard ready else{return}
        let result=try await controller.webView.evaluateJavaScript(#"""
        (()=>{
          Store.saveSettings({profile:{onboarded:true,names:{load:'姓名甲',zuo:'姓名乙',lin:'姓名丙'},prefs:[]}});
          Store.state.chats={load:[{role:'user',text:'PRIVATE_TRANSCRIPT'}]};
          Store.state.memories={load:[{t:'LOAD_PRIVATE'}],zuo:[{t:'ZUO_PRIVATE'}],lin:[{t:'LIN_PRIVATE'}]};
          return Object.fromEntries(['load','zuo','lin'].map(id=>[id,ThreePersonServices.context(id,[{role:'user',target:'all',text:'PUBLIC_TOPIC'}]).map(x=>x.content).join('\n')]));
        })()
        """#) as? [String:String]
        for (id,marker) in [("load","LOAD_PRIVATE"),("zuo","ZUO_PRIVATE"),("lin","LIN_PRIVATE")] {
            let prompt=try XCTUnwrap(result?[id]);XCTAssertTrue(prompt.contains(marker));XCTAssertTrue(prompt.contains("PUBLIC_TOPIC"));XCTAssertFalse(prompt.contains("PRIVATE_TRANSCRIPT"))
            for other in ["LOAD_PRIVATE","ZUO_PRIVATE","LIN_PRIVATE"] where other != marker {XCTAssertFalse(prompt.contains(other))}
        }
        let root=try XCTUnwrap(Bundle.main.resourceURL?.appendingPathComponent("Web"))
        for id in ["sakura","door-dusk","street-sunset","street-night","studio","corridor","door-night"] {
            for suffix in [".webp","-thumb.webp"] {
                let url=root.appendingPathComponent("assets/three-person/"+id+suffix)
                XCTAssertGreaterThan(try Data(contentsOf:url).count,1000)
            }
        }
    }
    @MainActor func testNativeVoiceStartCallbackMatchesActualPlayerAndStops() async throws {
        let controller=WebViewController(ephemeral:true);controller.loadViewIfNeeded()
        for _ in 0..<80 {
            if (try? await controller.webView.evaluateJavaScript("typeof ThreePersonScene==='object'")) as? Bool == true {break}
            try await Task.sleep(nanoseconds:150_000_000)
        }
        let url=try XCTUnwrap(Bundle.main.resourceURL?.appendingPathComponent("Web/Companion/bgm/01_infer.mp3"))
        let bytes=try Data(contentsOf:url).base64EncodedString()
        let payload=try JSONSerialization.data(withJSONObject:["data":bytes,"scene":true,"token":"native-fixture","characterId":"zuo"])
        let json=try XCTUnwrap(String(data:payload,encoding:.utf8))
        _ = try await controller.webView.evaluateJavaScript("window.__nativeSceneEvents=[];window.__iosVoiceState=s=>__nativeSceneEvents.push(s);IOSBridge.request('voice.play',"+json+").then(x=>window.__nativeSceneDone=x);void 0;")
        try await Task.sleep(nanoseconds:500_000_000)
        let events=try await controller.webView.evaluateJavaScript("__nativeSceneEvents") as? [[String:Any]]
        XCTAssertEqual(events?.first?["state"] as? String,"playing")
        XCTAssertEqual(events?.first?["token"] as? String,"native-fixture")
        XCTAssertEqual(events?.first?["characterId"] as? String,"zuo")
        _ = try await controller.webView.evaluateJavaScript("IOSBridge.request('voice.stop');void 0;")
        try await Task.sleep(nanoseconds:100_000_000)
        let end=try await controller.webView.evaluateJavaScript("__nativeSceneEvents.at(-1)") as? [String:Any]
        XCTAssertEqual(end?["state"] as? String,"stopped")
    }
    @MainActor func testDuckingNeverResumesManuallyPausedMusic() async throws {
        let music=BackgroundMusicService();defer{music.stop()}
        _ = try music.play(file:"01_infer.mp3",volume:0.23)
        AudioPlaybackSession.sceneSpeech(true)
        XCTAssertEqual(music.snapshot["volume"] as? Double ?? 0,0.23,accuracy:0.001)
        music.pause();let position=music.snapshot["elapsed"] as? Double ?? 0
        AudioPlaybackSession.sceneSpeech(false)
        try await Task.sleep(nanoseconds:250_000_000)
        XCTAssertTrue(music.snapshot["paused"] as? Bool ?? false)
        XCTAssertEqual(music.snapshot["elapsed"] as? Double ?? -1,position,accuracy:0.05)
    }
    @MainActor func testNativeWebResponseCompatibilityAndIndependentPublicMemory() async throws {
        let controller=WebViewController(ephemeral:true);controller.loadViewIfNeeded()
        for _ in 0..<100 {
            if (try? await controller.webView.evaluateJavaScript("typeof ThreePersonActors==='object'")) as? Bool == true {break}
            try await Task.sleep(nanoseconds:100_000_000)
        }
        let result=try await controller.webView.evaluateJavaScript(#"""
        (()=>{
          const plain=ThreePersonContent.parse('明天记得来图书馆。','load');
          let rejected=false;try{ThreePersonContent.parse('{"characterId":"lin","text":"wrong"}','load');}catch(_){rejected=true;}
          Store.state.memories={load:[{t:'PRIVATE_NATIVE_MEMORY'}]};
          ThreePersonStore.memory('公开约定：周末河边见');ThreePersonStore.outfit('load','home');ThreePersonStore.reading('manual',1.5);
          const isolated=ThreePersonStore.read(),prompt=ThreePersonServices.context('lin',[])[0].content;
          return {plain:plain.text,rejected,publicText:isolated.publicMemory.text,outfit:isolated.outfits.load,mode:isolated.reading.mode,privateMemory:Store.state.memories.load[0].t,shared:prompt.includes('周末河边见'),leaked:prompt.includes('PRIVATE_NATIVE_MEMORY')};
        })()
        """#) as? [String:Any]
        XCTAssertEqual(result?["plain"] as? String,"明天记得来图书馆。")
        XCTAssertEqual(result?["rejected"] as? Bool,true)
        XCTAssertEqual(result?["publicText"] as? String,"公开约定：周末河边见")
        XCTAssertEqual(result?["outfit"] as? String,"home")
        XCTAssertEqual(result?["mode"] as? String,"manual")
        XCTAssertEqual(result?["privateMemory"] as? String,"PRIVATE_NATIVE_MEMORY")
        XCTAssertEqual(result?["shared"] as? Bool,true);XCTAssertEqual(result?["leaked"] as? Bool,false)
        let paths=try await controller.webView.evaluateJavaScript("Object.values(ThreePersonActors.catalog).flatMap(list=>list.flatMap(item=>Object.values(item.moods).flatMap(pair=>[item.folder+pair.closed+'.webp',item.folder+pair.open+'.webp'])))") as? [String]
        let root=try XCTUnwrap(Bundle.main.resourceURL?.appendingPathComponent("Web"))
        for path in Set(try XCTUnwrap(paths)) {XCTAssertTrue(FileManager.default.fileExists(atPath:root.appendingPathComponent(path).path),path)}
    }
    @MainActor func testMouthPaintAndActualNativeSpeechCallbackInWKWebView() async throws {
        let controller=WebViewController(ephemeral:true)
        let scene=try XCTUnwrap(UIApplication.shared.connectedScenes.compactMap{$0 as? UIWindowScene}.first)
        let previousKey=scene.windows.first(where:{$0.isKeyWindow})
        let host=UIWindow(windowScene:scene);host.rootViewController=controller;host.makeKeyAndVisible()
        defer{controller.webView?.evaluateJavaScript("window.ThreePersonServices?.stopSpeech();window.ThreePersonActors?.stop();");host.isHidden=true;host.rootViewController=nil;previousKey?.makeKeyAndVisible()}
        controller.loadViewIfNeeded()
        for _ in 0..<100 {
            if (try? await controller.webView.evaluateJavaScript("typeof ThreePersonActors==='object'")) as? Bool == true {break}
            try await Task.sleep(nanoseconds:100_000_000)
        }
        let url=try XCTUnwrap(Bundle.main.resourceURL?.appendingPathComponent("Web/Companion/bgm/01_infer.mp3"))
        let bytes=try Data(contentsOf:url).base64EncodedString()
        let quoted=String(data:try JSONSerialization.data(withJSONObject:[bytes]),encoding:.utf8)!
        _ = try await controller.webView.evaluateJavaScript("window.__mouthAudio="+quoted+"[0];window.__mouthStart=false;window.__mouthStop=false;Store.saveSettings({minimaxKey:'native-fixture'});UnifiedUI.speechServices.translate=async t=>t;UnifiedUI.speechServices.synthesize=async()=>({data:__mouthAudio});const stage=document.getElementById('three-person-scene');stage.hidden=false;stage.dataset.mode='portrait';stage.style.setProperty('--tp-height',innerHeight+'px');stage.querySelectorAll('.tp-character').forEach((el,i)=>el.dataset.stagePosition=i===1?'front':i===0?'back-left':'back-right');window.__mouthMounted=false;ThreePersonActors.mount(stage).then(()=>window.__mouthMounted=true);void 0;")
        for _ in 0..<50 {if (try? await controller.webView.evaluateJavaScript("__mouthMounted")) as? Bool == true {break};try await Task.sleep(nanoseconds:50_000_000)}
        _ = try await controller.webView.evaluateJavaScript("ThreePersonServices.speak({id:'native-mouth',characterId:'load',text:'原生音频验证。'},1,()=>{__mouthStart=true;ThreePersonActors.talking('load','native-mouth');},()=>{__mouthStop=true;ThreePersonActors.talking(null);}).catch(e=>window.__mouthError=e.message);void 0;")
        for _ in 0..<50 {if (try? await controller.webView.evaluateJavaScript("__mouthStart")) as? Bool == true {break};try await Task.sleep(nanoseconds:50_000_000)}
        let started=try await controller.webView.evaluateJavaScript("__mouthStart") as? Bool
        XCTAssertEqual(started,true,"Actual AVAudioPlayer start must drive the production scene speech callback")
        let glow=try await controller.webView.evaluateJavaScript("(()=>{const el=document.querySelector('#three-person-scene [data-character=load]'),p=getComputedStyle(el,'::before');return el.classList.contains('speaking')&&parseFloat(p.width)>30&&(p.animationName==='tp-speaking-arrival'||matchMedia('(prefers-reduced-motion:reduce)').matches);})()") as? Bool
        XCTAssertEqual(glow,true,"Only actual playback should light the transparent sprite outline")
        // Freeze the outline before comparing mouth pixels, so the pulse cannot produce a false positive.
        _ = try await controller.webView.evaluateJavaScript("const stable=document.createElement('style');stable.textContent='.tp-character::before{animation:none!important;transition:none!important}';document.head.append(stable);void 0;")
        let data=try await controller.webView.evaluateJavaScript("(()=>{const m=document.querySelector('#three-person-scene [data-character=load] .tp-mouth'),r=m.getBoundingClientRect(),c=m.style.clipPath.match(/[0-9.]+/g).map(Number);return {width:r.width,height:r.height,x:r.x+r.width*c[3]/100-2,y:r.y+r.height*c[0]/100-2,cropWidth:r.width*(100-c[1]-c[3])/100+4,cropHeight:r.height*(100-c[0]-c[2])/100+4};})()") as? [String:Double]
        let metrics=try XCTUnwrap(data);XCTAssertGreaterThan(metrics["width"] ?? 0,30)
        let config=WKSnapshotConfiguration();config.rect=CGRect(x:metrics["x"]!,y:metrics["y"]!,width:metrics["cropWidth"]!,height:metrics["cropHeight"]!)
        _ = try await controller.webView.evaluateJavaScript("document.querySelector('#three-person-scene [data-character=load] .tp-mouth').style.setProperty('opacity','0','important');void 0;")
        let closedResult=try await controller.webView.takeSnapshot(configuration:config)
        let closed=try XCTUnwrap(closedResult)
        _ = try await controller.webView.evaluateJavaScript("document.querySelector('#three-person-scene [data-character=load] .tp-mouth').style.setProperty('opacity','1','important');void 0;")
        let openResult=try await controller.webView.takeSnapshot(configuration:config)
        let open=try XCTUnwrap(openResult)
        XCTAssertNotEqual(closed.pngData(),open.pngData(),"Native WKWebView must paint visibly different closed/open mouth pixels")
        for (name,image) in [("native-mouth-closed",closed),("native-mouth-open",open)] {let attachment=XCTAttachment(image:image);attachment.name=name;attachment.lifetime = .keepAlways;add(attachment)}
        _ = try await controller.webView.evaluateJavaScript("document.querySelector('#three-person-scene [data-character=load] .tp-mouth').style.removeProperty('opacity');ThreePersonServices.stopSpeech();ThreePersonActors.stop();void 0;")
        try await Task.sleep(nanoseconds:100_000_000)
        let finalMouth=try await controller.webView.evaluateJavaScript("document.querySelector('#three-person-scene [data-character=load]').dataset.mouth") as? String
        XCTAssertEqual(finalMouth,"closed")
    }
    func testSceneBackgroundsRejectInvalidIdentifiers() {
        XCTAssertThrowsError(try SceneBackgroundStore.image("../../Info.plist"))
        XCTAssertThrowsError(try SceneBackgroundStore.remove("sakura"))
    }
}

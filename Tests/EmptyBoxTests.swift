import XCTest
import WebKit
import UIKit
@testable import EmptyBox

final class EmptyBoxTests: XCTestCase {
    @MainActor private func whenCompanionReady(_ controller:WebViewController, completion:@escaping()->Void) {
        let deadline=Date().addingTimeInterval(30)
        func check(){
            controller.webView.evaluateJavaScript("document.readyState==='complete' && !!window.CompanionFeatures && !!window.IOSCompanion && !!window.L188Features"){value,error in
                if value as? Bool == true { completion();return }
                if Date()>deadline { XCTFail("Companion never became ready: \(String(describing:error))");completion();return }
                DispatchQueue.main.asyncAfter(deadline:.now()+0.25){check()}
            }
        }
        check()
    }

    @MainActor func testL188FileURLGalleryLoadsWithoutFetch() throws {
        let seed:[String:Any]=["settings":["key":"","profile":["names":["load":"测试"],"onboarded":true],"companionProfile":["proactive":false,"proactiveCalls":false,"sleepReminder":false]],"chats":["load":[]]]
        let controller=WebViewController(companionRoute:"chat-load",seed:seed,usesEphemeralStore:true);controller.loadViewIfNeeded()
        let done=expectation(description:"Bundled catalog, preset and CG work from file URL")
        whenCompanionReady(controller){
            controller.webView.evaluateJavaScript("L188Features.menu();document.getElementById('l188Gallery').click();true"){_,error in
                XCTAssertNil(error)
                DispatchQueue.main.asyncAfter(deadline:.now()+2){
                    controller.webView.evaluateJavaScript("({scheme:location.protocol,files:window.L188Catalog?.length,preset:!!window.L188Preset?.persona,image:document.getElementById('l188CGImage')?.naturalWidth||0,error:document.getElementById('l188Status')?.textContent,errors:window.__companionErrors||[]})"){value,error in
                        XCTAssertNil(error);let r=value as? [String:Any]
                        XCTAssertEqual(r?["scheme"] as? String,"file:")
                        XCTAssertEqual(r?["files"] as? Int,53);XCTAssertEqual(r?["preset"] as? Bool,true)
                        XCTAssertGreaterThan(r?["image"] as? Int ?? 0,0)
                        XCTAssertEqual(r?["error"] as? String,"")
                        XCTAssertEqual((r?["errors"] as? [String])?.count,0);done.fulfill()
                    }
                }
            }
        }
        wait(for:[done],timeout:45)
    }
    func testL188ResourcesAndSpeechPermissionAreBundled() throws {
        let root=try XCTUnwrap(Bundle.main.resourceURL?.appendingPathComponent("Web/Companion"))
        let catalog=try JSONSerialization.jsonObject(with:Data(contentsOf:root.appendingPathComponent("L188/catalog.json"))) as? [[String:Any]]
        XCTAssertEqual(catalog?.count,53)
        for item in catalog ?? []{
            let path=try XCTUnwrap(item["ios_path"] as? String)
            XCTAssertTrue(FileManager.default.fileExists(atPath:root.appendingPathComponent(path).path))
        }
        XCTAssertTrue(FileManager.default.fileExists(atPath:root.appendingPathComponent("l188-features.js").path))
        XCTAssertNotNil(Bundle.main.object(forInfoDictionaryKey:"NSSpeechRecognitionUsageDescription"))
    }

    @MainActor func testL188MutationAndBackupInRealWKWebView() throws {
        let seed:[String:Any]=["settings":["key":"fixture-private","profile":["names":["load":"测试"],"onboarded":true],"companionProfile":["proactive":false,"proactiveCalls":false,"sleepReminder":false]],"chats":["load":[["role":"user","text":"修改前","ts":1000]],"zuo":[["role":"user","text":"保留左见","ts":2000]]],"day":["index":17]]
        let controller=WebViewController(companionRoute:"chat-load",seed:seed,usesEphemeralStore:true);controller.loadViewIfNeeded()
        let done=expectation(description:"L188 incremental mutation runs in native WKWebView")
        whenCompanionReady(controller){
            let script="""
            (()=>{const F=CompanionFeatures,original=F.state.chats.load[0];F.state.chats.load=IOSCompanion.mutateMessage('load',original,{...original,text:'修改后'});F.saveChats();F.renderMessages();const root=IOSCompanion.readCanonical();return {tools:!!document.getElementById('l188Tools'),old:root.chats.load.some(m=>m.text==='修改前'),edited:root.chats.load.some(m=>m.text==='修改后'),other:root.chats.zuo[0].text,day:root.day.index,redacted:!JSON.stringify(L188Features.backupPack()).includes('fixture-private'),errors:window.__companionErrors||[]};})()
            """
            controller.webView.evaluateJavaScript(script){value,error in
                XCTAssertNil(error);let r=value as? [String:Any]
                XCTAssertEqual(r?["tools"] as? Bool,true);XCTAssertEqual(r?["old"] as? Bool,false)
                XCTAssertEqual(r?["edited"] as? Bool,true);XCTAssertEqual(r?["other"] as? String,"保留左见")
                XCTAssertEqual(r?["day"] as? Int,17);XCTAssertEqual(r?["redacted"] as? Bool,true)
                XCTAssertEqual((r?["errors"] as? [String])?.count,0);done.fulfill()
            }
        }
        wait(for:[done],timeout:45)
    }

    func testBundledOriginalAssets() throws {
        let root = try XCTUnwrap(Bundle.main.resourceURL?.appendingPathComponent("Web"))
        XCTAssertTrue(FileManager.default.fileExists(atPath: root.appendingPathComponent("index.html").path))
        XCTAssertTrue(FileManager.default.fileExists(atPath: root.appendingPathComponent("js/engine.js").path))
        let files = try FileManager.default.subpathsOfDirectory(atPath: root.path)
        XCTAssertEqual(files.filter { $0.hasSuffix(".webp") && !$0.hasPrefix("Companion/") }.count, 320)
        XCTAssertEqual(files.filter { $0.hasSuffix(".webp") && $0.hasPrefix("Companion/") }.count, 209)
        XCTAssertNotNil(Bundle.main.url(forResource: "ios-bridge", withExtension: "js"))
    }

    @MainActor func testWKWebViewBootsOriginalApplication() throws {
        let controller = WebViewController(); controller.loadViewIfNeeded()
        let done = expectation(description: "Original scripts boot in WKWebView")
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) {
            controller.webView.evaluateJavaScript("({title:document.title,characters:Object.keys(window.CHARACTERS||{}),engine:typeof Engine,store:typeof Store,bridge:typeof window.NativeHttp?.post,error:window.__lastError||'',screen:document.querySelector('.screen.active')?.id})") { value, error in
                XCTAssertNil(error)
                let result = value as? [String: Any]
                XCTAssertEqual(result?["title"] as? String, "空盒子 · 日常")
                XCTAssertEqual(Set(result?["characters"] as? [String] ?? []), Set(["load", "zuo", "lin"]))
                XCTAssertEqual(result?["engine"] as? String, "object")
                XCTAssertEqual(result?["store"] as? String, "object")
                XCTAssertEqual(result?["bridge"] as? String, "function")
                XCTAssertEqual(result?["error"] as? String, "")
                XCTAssertNotNil(result?["screen"] as? String)
                done.fulfill()
            }
        }
        wait(for: [done], timeout: 25)
    }

    func testInvalidHTTPAddressIsRejectedWithoutNetwork() {
        let done = expectation(description: "Invalid URL rejected")
        HTTPClient.post(url: "file:///etc/passwd", headers: [:], body: "{}") { result in
            if case .success = result { XCTFail("Invalid protocol accepted") }; done.fulfill()
        }
        wait(for: [done], timeout: 2)
    }

    @MainActor func testImportedMusicDecodedByNativePlayer() throws {
        let url=try XCTUnwrap(Bundle.main.resourceURL?.appendingPathComponent("Web/Companion/bgm/01_infer.mp3"))
        let bytes=try Data(contentsOf:url)
        let media=MediaPlaybackService()
        let result=try media.loadMusic(bytes)
        XCTAssertGreaterThan(result["duration"] as? Double ?? 0,10)
        XCTAssertEqual(result["bytes"] as? Int,bytes.count)
        media.clear()
    }

    @MainActor func testCompanionBootsWithoutReplacingLegacyStorage() throws {
        let seed:[String:Any]=["settings":["key":"","base":"https://api.deepseek.com/v1","model":"deepseek-chat","profile":["names":["load":"原存档名字"],"onboarded":true]],"chats":["zuo":[["role":"user","text":"原聊天保留","ts":1000]]],"memories":["lin":[["t":"原记忆保留","ts":1000]]]]
        let controller=WebViewController(companionRoute:"date",seed:seed,usesEphemeralStore:true)
        controller.loadViewIfNeeded()
        let done=expectation(description:"Companion boots in existing WKWebView host")
        whenCompanionReady(controller){
            controller.webView.evaluateJavaScript("({features:typeof CompanionFeatures,date:document.getElementById('screen-date').hidden,chat:JSON.parse(localStorage.getItem('eb_chats_v1')).zj[0].text,name:JSON.parse(localStorage.getItem('eb_profile_v1')).name,legacy:JSON.parse(localStorage.getItem('emptybox.daily.v3')).chats.zuo[0].text,errors:window.__companionErrors||[]})"){value,error in
                XCTAssertNil(error)
                let result=value as? [String:Any]
                XCTAssertEqual(result?["features"] as? String,"object")
                XCTAssertEqual(result?["date"] as? Bool,false)
                XCTAssertEqual(result?["chat"] as? String,"原聊天保留")
                XCTAssertEqual(result?["legacy"] as? String,"原聊天保留")
                XCTAssertEqual(result?["name"] as? String,"原存档名字")
                XCTAssertEqual((result?["errors"] as? [String])?.count,0)
                done.fulfill()
            }
        }
        wait(for:[done],timeout:45)
    }

    @MainActor func testFirstRunChatAndPersistentMemory() throws {
        // WebKit throttles timers in offscreen views; exercise the visible app window.
        let delegate = try XCTUnwrap(UIApplication.shared.delegate as? AppDelegate)
        let controller = try XCTUnwrap(delegate.window?.rootViewController as? WebViewController)
        let done = expectation(description: "Original first-run workflow sends and saves a local chat")
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) {
            let script = """
            (() => {
              if (!Store.profile().onboarded) {
                document.getElementById('ob-name-load').value = 'iOS 测试';
                document.getElementById('ob-next1').click();
                document.getElementById('ob-next2').click();
                document.getElementById('ob-ai-off').click();
                document.getElementById('ob-done').click();
              }
              Store.saveSettings({key:''});
              window.__openPlace('load');
              const place=World.currentPlace('load');
              const buttons=[...document.querySelectorAll('#place-modal .place-btn')];
              const button=place.id==='home' ? buttons[0] : buttons.find(b=>b.textContent.includes('他在这里'));
              button.click();
              return true;
            })()
            """
            controller.webView.evaluateJavaScript(script) { _, error in
                XCTAssertNil(error)
                DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) {
                    controller.webView.evaluateJavaScript("document.getElementById('input').value='iOS 本地聊天验证';document.getElementById('composer').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));Store.addMemories('load',['iOS 测试记忆']);IOSBridge.flush();") { _, error in
                        XCTAssertNil(error)
                        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
                            controller.webView.evaluateJavaScript("({sent:Store.chat('load').some(m=>m.role==='user'&&m.text==='iOS 本地聊天验证'),memory:Store.memories('load').some(m=>m.t==='iOS 测试记忆'),saved:JSON.parse(localStorage.getItem('emptybox.daily.v3')).chats.load.some(m=>m.text==='iOS 本地聊天验证'),error:window.__lastError||''})") { value, error in
                                XCTAssertNil(error)
                                let data=value as? [String: Any]
                                XCTAssertEqual(data?["sent"] as? Bool,true)
                                XCTAssertEqual(data?["memory"] as? Bool,true)
                                XCTAssertEqual(data?["saved"] as? Bool,true)
                                XCTAssertEqual(data?["error"] as? String,"")
                                done.fulfill()
                            }
                        }
                    }
                }
            }
        }
        wait(for:[done],timeout:30)
    }
}

import XCTest
import WebKit
import UIKit
@testable import EmptyBox

final class EmptyBoxTests: XCTestCase {
    func testUnifiedBrandAndSettingsResources() throws {
        XCTAssertEqual(Bundle.main.object(forInfoDictionaryKey: "CFBundleDisplayName") as? String, "空盒子.伴侣")
        XCTAssertNotNil(Bundle.main.object(forInfoDictionaryKey: "CFBundleIcons"))
        let page = try XCTUnwrap(Bundle.main.resourceURL?.appendingPathComponent("Web/index.html"))
        let html = try String(contentsOf: page, encoding: .utf8)
        XCTAssertTrue(html.contains("<p class=\"app-version\">版本 2.2.2</p>"))
        XCTAssertFalse(html.contains("（构建"))
        XCTAssertFalse(html.contains("Load 会叫你 Lily，左见和林创会叫你川野。"))
        XCTAssertTrue(html.contains("作者：川野  抖音号：83462624018 本软件为同人二创，无偿分享，禁止倒卖！！"))
        XCTAssertTrue(html.contains("角色、立绘与剧情来自《Empty Box 空盒子》。"))
        XCTAssertTrue(html.contains("id=\"ob-name-load\" placeholder=\"例如：me\""))
        XCTAssertFalse(html.contains("placeholder=\"例如：Lily\""))
    }
    func testBundledOriginalAssets() throws {
        let root = try XCTUnwrap(Bundle.main.resourceURL?.appendingPathComponent("Web"))
        XCTAssertTrue(FileManager.default.fileExists(atPath: root.appendingPathComponent("index.html").path))
        XCTAssertTrue(FileManager.default.fileExists(atPath: root.appendingPathComponent("js/engine.js").path))
        let files = try FileManager.default.subpathsOfDirectory(atPath: root.path)
        XCTAssertEqual(files.filter { $0.hasSuffix(".webp") && !$0.hasPrefix("Companion/") && !$0.hasPrefix("assets/three-person/") }.count, 320)
        XCTAssertEqual(files.filter { $0.hasSuffix(".webp") && $0.hasPrefix("Companion/") }.count, 209)
        XCTAssertNotNil(Bundle.main.url(forResource: "ios-bridge", withExtension: "js"))
        XCTAssertTrue(FileManager.default.fileExists(atPath: root.appendingPathComponent("js/conversation-clock.js").path))
    }

    @MainActor func testWKWebViewBootsOriginalApplication() async throws {
        // Host the page visibly: background WKWebView timers can be throttled on CI.
        let scene = try XCTUnwrap(UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first)
        let previous = scene.windows.first(where: { $0.isKeyWindow })
        let host = UIWindow(windowScene: scene)
        let controller = WebViewController(ephemeral: true)
        defer { host.isHidden = true; host.rootViewController = nil; previous?.makeKeyAndVisible() }
        host.rootViewController = controller; host.makeKeyAndVisible(); controller.loadViewIfNeeded()
        var ready = false
        for _ in 0..<300 {
            if (try? await controller.webView.evaluateJavaScript("typeof Engine==='object' && typeof Store==='object' && typeof window.NativeHttp?.post==='function' && !!document.querySelector('.screen.active')")) as? Bool == true {
                ready = true; break
            }
            try await Task.sleep(nanoseconds: 100_000_000)
        }
        XCTAssertTrue(ready, "Original scripts must boot in the visible WKWebView")
        guard ready else { return }
        // A JSON string cannot fail WebKit bridging because an object contains undefined.
        let rawJSON = try await controller.webView.evaluateJavaScript("JSON.stringify({title:document.title,characters:Object.keys(window.CHARACTERS||{}),engine:typeof Engine,store:typeof Store,bridge:typeof window.NativeHttp?.post,error:window.__lastError||'',screen:document.querySelector('.screen.active')?.id||''})")
        let json = try XCTUnwrap(rawJSON as? String)
        let result = try XCTUnwrap(try JSONSerialization.jsonObject(with: Data(json.utf8)) as? [String: Any])
        XCTAssertEqual(result["title"] as? String, "空盒子.伴侣")
        XCTAssertEqual(Set(result["characters"] as? [String] ?? []), Set(["load", "zuo", "lin"]))
        XCTAssertEqual(result["engine"] as? String, "object")
        XCTAssertEqual(result["store"] as? String, "object")
        XCTAssertEqual(result["bridge"] as? String, "function")
        XCTAssertEqual(result["error"] as? String, "")
        XCTAssertFalse((result["screen"] as? String ?? "").isEmpty)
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
        let controller=WebViewController(companionRoute:"date",seed:seed,ephemeral:true)
        controller.loadViewIfNeeded()
        let done=expectation(description:"Companion boots in existing WKWebView host")
        DispatchQueue.main.asyncAfter(deadline:.now()+6){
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
        wait(for:[done],timeout:25)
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

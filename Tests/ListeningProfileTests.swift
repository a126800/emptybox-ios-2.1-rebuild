import XCTest
import WebKit
@testable import EmptyBox

final class ListeningProfileTests: XCTestCase {
    @MainActor func testRealFileFrameUsesThreeProfilesAndRefreshesClearedAvatars() async throws {
        let avatar = "data:image/svg+xml," + "<svg xmlns='http://www.w3.org/2000/svg' width='20' height='20'><rect width='20' height='20' fill='purple'/></svg>".addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed)!
        let names = ["load":"Load称呼","zuo":"左见称呼","lin":"林创称呼"]
        let seed: [String:Any] = ["settings":["key":"test-private-key","proactive":false,"profile":["onboarded":true,"names":names],"companionProfile":["avatar":avatar,"charAvatars":["load":avatar,"zj":avatar,"lc":avatar],"proactive":false,"sleepReminder":false,"proactiveCalls":false]]]
        let controller = WebViewController(companionRoute: "listen", seed: seed, ephemeral: true)
        controller.loadViewIfNeeded()
        // Inspect the real opaque file subframe via messages, never parent DOM access.
        let setup = #"""
        if(window.top!==window){
          window.addEventListener('message',e=>{
            if(e.source!==window.parent||e.data?.type!=='test-profile-snapshot')return;
            document.querySelector('.choice[data-char='+e.data.character+']').click();
            const result={name:document.getElementById('meName').textContent,avatar:document.getElementById('meAvatar').getAttribute('src'),characterAvatar:document.getElementById('whoAvatar').getAttribute('src'),characterName:document.getElementById('whoName').textContent};
            window.parent.postMessage({type:'test-profile-result',result},'*');
          });
        }else window.addEventListener('message',e=>{
          const f=document.getElementById('listenFrame');
          if(e.source!==f?.contentWindow)return;
          if(e.data?.type==='test-profile-result')window.__testProfileResult=e.data.result;
          if(e.data?.type==='listen-profile-request')window.__testProfileRequested=true;
        });
        """#
        controller.webView.configuration.userContentController.addUserScript(WKUserScript(source:setup,injectionTime:.atDocumentStart,forMainFrameOnly:false))
        controller.webView.reload()
        func waitFor(_ expression:String) async throws {
            for _ in 0..<80 {
                if (try? await controller.webView.evaluateJavaScript(expression)) as? Bool == true { return }
                try await Task.sleep(nanoseconds:200_000_000)
            }
            XCTFail("Timed out waiting for real frame: \(expression)")
        }
        try await waitFor("!!(window.__companionRouteReady&&window.__testProfileRequested)")
        // The ready handshake is asynchronous; request a snapshot until the expected profile arrives.
        func snapshot(_ character:String, expected:String) async throws -> [String:Any] {
            for _ in 0..<40 {
                _ = try await controller.webView.evaluateJavaScript("window.__testProfileResult=null;document.getElementById('listenFrame').contentWindow.postMessage({type:'test-profile-snapshot',character:'\(character)'},'*');")
                try await Task.sleep(nanoseconds:150_000_000)
                if let value = try await controller.webView.evaluateJavaScript("window.__testProfileResult") as? [String:Any], value["name"] as? String == expected { return value }
            }
            XCTFail("Profile did not synchronize for \(character)")
            return [:]
        }
        for (id,name,label) in [("load","Load称呼","Load"),("zj","左见称呼","左见"),("lc","林创称呼","林创")] {
            let result = try await snapshot(id,expected:name)
            XCTAssertEqual(result["avatar"] as? String,avatar)
            XCTAssertEqual(result["characterAvatar"] as? String,avatar)
            XCTAssertEqual(result["characterName"] as? String,label)
        }
        _ = try await controller.webView.evaluateJavaScript("const r=IOSCompanion.readCanonical();r.settings.profile.names.lin='更新称呼';r.settings.companionProfile.avatar='';r.settings.companionProfile.charAvatars.lc='';localStorage.setItem('emptybox.daily.v3',JSON.stringify(r));")
        let updated = try await snapshot("lc",expected:"更新称呼")
        XCTAssertEqual(updated["characterAvatar"] as? String,"full/lc_normal.webp")
        XCTAssertTrue((updated["avatar"] as? String)?.hasPrefix("data:image/svg+xml;charset") == true)
    }
    func testAboutContainsRequestedAuthorText() throws {
        let url = try XCTUnwrap(Bundle.main.resourceURL?.appendingPathComponent("Web/index.html"))
        let html = try String(contentsOf:url,encoding:.utf8)
        XCTAssertTrue(html.contains("作者：川野  抖音号：83462624018 本软件为同人二创，无偿分享，禁止倒卖！！"))
    }
}

import XCTest
import WebKit
@testable import EmptyBox

final class MessageBubbleTests: XCTestCase {
    @MainActor func testSavedAndAnimatedRepliesHaveSeparateBubblesForAllThreeCharacters() async throws {
        let seed: [String: Any] = ["settings": ["key": "bubble-fixture", "base": "https://bubble.fixture.invalid/v1", "model": "bubble-fixture", "proactive": false, "voiceEnabled": false, "profile": ["onboarded": true, "names": ["load": "测试"]], "companionProfile": ["proactive": false, "proactiveCalls": false, "jealousy": false, "voiceEnabled": false]]]
        let controller = WebViewController(companionRoute: "chat-load", seed: seed, ephemeral: true)
        controller.loadViewIfNeeded()
        var ready = false
        for _ in 0..<80 {
            if (try? await controller.webView.evaluateJavaScript("window.__companionRouteReady===true")) as? Bool == true { ready = true; break }
            try await Task.sleep(nanoseconds: 150_000_000)
        }
        XCTAssertTrue(ready); guard ready else { return }
        let setup = #"""
        window.__bubbleFixture='[emotion:smile]第一段。\n\n[emotion:normal]第二段。';
        window.fetch=async()=>new Response(JSON.stringify({choices:[{message:{content:__bubbleFixture}}]}),{status:200,headers:{'content-type':'application/json'}});void 0;
        """#
        _ = try await controller.webView.evaluateJavaScript(setup)
        for cid in ["load", "zj", "lc"] {
            let show = "CompanionFeatures.state.chats['\(cid)']=[{role:'user',text:'用户自己\\n换行',ts:1},{role:'assistant',text:__bubbleFixture,ts:2}];CompanionFeatures.openChat('\(cid)');void 0;"
            _ = try await controller.webView.evaluateJavaScript(show)
            let saved = try await controller.webView.evaluateJavaScript("[...document.querySelectorAll('#messages > .msg.load .bubble')].map(n=>n.textContent)") as? [String]
            XCTAssertEqual(saved, ["第一段。", "第二段。"], cid)
            let players = try await controller.webView.evaluateJavaScript("document.querySelectorAll('#messages > .msg.player').length") as? Int
            XCTAssertEqual(players, 1)
            _ = try await controller.webView.evaluateJavaScript("document.getElementById('input').value='分段验收';document.getElementById('send').click();void 0;")
            var finished = false
            for _ in 0..<50 {
                if (try await controller.webView.evaluateJavaScript("!CompanionFeatures.state.busy && CompanionFeatures.state.chats['\(cid)'].length===4")) as? Bool == true { finished = true; break }
                try await Task.sleep(nanoseconds: 150_000_000)
            }
            XCTAssertTrue(finished, cid)
            let live = try await controller.webView.evaluateJavaScript("[...document.querySelectorAll('#messages > .msg.load .bubble')].map(n=>n.textContent)") as? [String]
            XCTAssertEqual(live, ["第一段。", "第二段。", "第一段。", "第二段。"], cid)
            let original = try await controller.webView.evaluateJavaScript("CompanionFeatures.state.chats['\(cid)'][3].text===__bubbleFixture") as? Bool
            XCTAssertEqual(original, true, "Keep one original assistant turn in persistent storage")
            _ = try await controller.webView.evaluateJavaScript("CompanionFeatures.openChat('\(cid)');void 0;")
            let reopened = try await controller.webView.evaluateJavaScript("document.querySelectorAll('#messages > .msg.load').length") as? Int
            XCTAssertEqual(reopened, 4, cid)
        }
    }
}

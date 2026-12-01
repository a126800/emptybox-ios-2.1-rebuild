import XCTest
import UIKit
import WebKit
@testable import EmptyBox

final class HomeCardVideoTests:XCTestCase {
    @MainActor func testRealBundledCardVideosWaitThenDecodeOneAtATimeAndReleaseWhenCovered() async throws {
        let scene=try XCTUnwrap(UIApplication.shared.connectedScenes.compactMap{$0 as? UIWindowScene}.first)
        let original=scene.windows.first(where:{$0.isKeyWindow})
        let window=UIWindow(windowScene:scene),controller=WebViewController(ephemeral:true)
        window.rootViewController=controller;window.makeKeyAndVisible();controller.loadViewIfNeeded()
        defer {window.isHidden=true;original?.makeKeyAndVisible()}
        var ready=false
        for _ in 0..<90 {
            if (try? await controller.webView?.evaluateJavaScript("typeof window.HomeCardVideos==='object'&&typeof Store==='object'&&typeof window.UnifiedUI==='object'&&document.readyState==='complete'")) as? Bool == true {ready=true;break}
            try await Task.sleep(nanoseconds:200_000_000)
        }
        XCTAssertTrue(ready,"Real page failed to initialize")
        guard ready else {return}
        let setup="""
        if(!Store.profile().onboarded){document.getElementById('ob-name-load').value='视频回归';document.getElementById('ob-next1').click();document.getElementById('ob-next2').click();document.getElementById('ob-ai-off').click();document.getElementById('ob-done').click();}
        if(typeof window.__backHandler==='function')window.__backHandler();window.__cardVideoEvents=[];
        document.addEventListener('playing',e=>{if(e.target.classList.contains('home-card-video'))__cardVideoEvents.push({character:e.target.dataset.character,at:performance.now(),count:document.querySelectorAll('.home-card-video[src]').length,muted:e.target.muted,inline:e.target.playsInline,width:e.target.videoWidth,duration:e.target.duration});},true);
        window.__cardVideoStart=performance.now();HomeCardVideos.reset();void 0;
        """
        _ = try await controller.webView.evaluateJavaScript(setup)
        try await Task.sleep(nanoseconds:2_000_000_000)
        let countBefore=try await controller.webView.evaluateJavaScript("document.querySelectorAll('.home-card-video[src]').length") as? Int
        XCTAssertEqual(countBefore,0)
        var events:[[String:Any]]=[]
        for _ in 0..<65 {
            events=try await controller.webView.evaluateJavaScript("window.__cardVideoEvents") as? [[String:Any]] ?? []
            if events.count>=4 {break}
            try await Task.sleep(nanoseconds:400_000_000)
        }
        XCTAssertEqual(Array(events.prefix(4)).compactMap{$0["character"] as? String},["load","zuo","lin","load"])
        let began=try await controller.webView.evaluateJavaScript("window.__cardVideoStart") as? Double ?? 0
        XCTAssertGreaterThanOrEqual((events.first?["at"] as? Double ?? 0)-began,2900)
        for event in events {
            XCTAssertEqual(event["count"] as? Int,1)
            XCTAssertEqual(event["muted"] as? Bool,true)
            XCTAssertEqual(event["inline"] as? Bool,true)
            XCTAssertGreaterThan(event["width"] as? Int ?? 0,0)
            XCTAssertGreaterThan(event["duration"] as? Double ?? 0,3)
        }
        _ = try await controller.webView.evaluateJavaScript("HomeCardVideos.setCovered(true);void 0;")
        let countAfter=try await controller.webView.evaluateJavaScript("document.querySelectorAll('.home-card-video[src]').length") as? Int
        XCTAssertEqual(countAfter,0)
    }
}

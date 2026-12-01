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
        window.__seenCardVideos=new WeakSet();document.addEventListener('playing',e=>{if(e.target.classList.contains('home-card-video')&&!__seenCardVideos.has(e.target)){__seenCardVideos.add(e.target);__cardVideoEvents.push({character:e.target.dataset.character,at:performance.now(),count:document.querySelectorAll('.home-card-video[src]').length,muted:e.target.muted,inline:e.target.playsInline,width:e.target.videoWidth,duration:e.target.duration});}},true);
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

        let controls=try await controller.webView.evaluateJavaScript("document.querySelectorAll('#cards .card-video-control').length") as? Int
        XCTAssertEqual(controls,0,"User requested no play or pause buttons on character cards")
        _ = try await controller.webView.evaluateJavaScript("window.__originalCardVideoPlay=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){return this.tagName==='VIDEO'?Promise.reject(new DOMException('blocked regression fixture','NotAllowedError')):__originalCardVideoPlay.call(this);};HomeCardVideos.setCovered(false);HomeCardVideos.reset();void 0;")
        var blocked=false
        for _ in 0..<30 {
            if (try await controller.webView.evaluateJavaScript("HomeCardVideos.snapshot().error.length>0")) as? Bool == true {blocked=true;break}
            try await Task.sleep(nanoseconds:200_000_000)
        }
        XCTAssertTrue(blocked,"Denied autoplay must be reported in Settings")
        _ = try await controller.webView.evaluateJavaScript("HTMLMediaElement.prototype.play=window.__originalCardVideoPlay;document.getElementById('btn-settings').click();void 0;")
        let error=try await controller.webView.evaluateJavaScript("document.getElementById('home-video-setting-status').textContent") as? String ?? ""
        XCTAssertFalse(error.isEmpty,"Failure must remain visible in Settings")
        _ = try await controller.webView.evaluateJavaScript("document.getElementById('ui-home-videos').checked=false;document.getElementById('ui-home-videos').dispatchEvent(new Event('change'));document.getElementById('btn-settings-back').click();void 0;")
        try await Task.sleep(nanoseconds:3_300_000_000)
        let disabled=try await controller.webView.evaluateJavaScript("({enabled:Store.settings().homeVideos,media:document.querySelectorAll('.home-card-video,.card-video-poster').length,avatar:getComputedStyle(document.querySelector('#cards .card .art')).opacity})") as? [String:Any]
        XCTAssertEqual(disabled?["enabled"] as? Bool,false)
        XCTAssertEqual(disabled?["media"] as? Int,0)
        XCTAssertEqual(disabled?["avatar"] as? String,"1")
        controller.webView.reload()
        try await Task.sleep(nanoseconds:500_000_000)
        var loaded=false
        for _ in 0..<60 {
            if (try? await controller.webView.evaluateJavaScript("typeof HomeCardVideos==='object'&&typeof UnifiedUI==='object'&&document.readyState==='complete'")) as? Bool == true {loaded=true;break}
            try await Task.sleep(nanoseconds:200_000_000)
        }
        XCTAssertTrue(loaded)
        let persisted=try await controller.webView.evaluateJavaScript("Store.settings().homeVideos") as? Bool
        XCTAssertEqual(persisted,false)
        _ = try await controller.webView.evaluateJavaScript("document.getElementById('btn-settings').click();document.getElementById('ui-home-videos').checked=true;document.getElementById('ui-home-videos').dispatchEvent(new Event('change'));document.getElementById('btn-settings-back').click();void 0;")
        var resumed=false
        for _ in 0..<50 {
            if (try await controller.webView.evaluateJavaScript("(document.querySelector('.card-video-playing[data-character=load] video')?.currentTime||0)>.2")) as? Bool == true {resumed=true;break}
            try await Task.sleep(nanoseconds:150_000_000)
        }
        XCTAssertTrue(resumed,"Settings on must restart real decoded video without a card control")
        _ = try await controller.webView.evaluateJavaScript("HomeCardVideos.setCovered(true);void 0;")

    }
}

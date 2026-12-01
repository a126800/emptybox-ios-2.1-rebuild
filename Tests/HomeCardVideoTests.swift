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
        let posters=try await controller.webView.evaluateJavaScript("Array.from(document.querySelectorAll('.card-video-poster')).filter(p=>p.complete&&p.naturalWidth>0&&getComputedStyle(p).display!=='none').length") as? Int
        XCTAssertEqual(posters,3,"All three cards must retain a real, visible video frame")
        _ = try await controller.webView.evaluateJavaScript("window.__originalCardVideoPlay=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){return this.tagName==='VIDEO'?Promise.reject(new DOMException('blocked regression fixture','NotAllowedError')):__originalCardVideoPlay.call(this);};HomeCardVideos.setCovered(false);HomeCardVideos.reset();void 0;")
        var blocked=false
        for _ in 0..<30 {
            if (try await controller.webView.evaluateJavaScript("!!document.querySelector('.card-video-control[data-state=blocked]')")) as? Bool == true {blocked=true;break}
            try await Task.sleep(nanoseconds:200_000_000)
        }
        XCTAssertTrue(blocked,"Denied autoplay must show a user recovery button instead of disappearing")
        _ = try await controller.webView.evaluateJavaScript("HTMLMediaElement.prototype.play=window.__originalCardVideoPlay;void 0;")
        for character in ["load","zuo","lin"] {
            _ = try await controller.webView.evaluateJavaScript("document.querySelector('[data-video-character="+character+"]').click();void 0;")
            var playing=false
            for _ in 0..<30 {
                if (try await controller.webView.evaluateJavaScript("(document.querySelector('.card-video-playing[data-character="+character+"] video')?.currentTime||0)>.2")) as? Bool == true {playing=true;break}
                try await Task.sleep(nanoseconds:150_000_000)
            }
            XCTAssertTrue(playing,"Explicit card play must decode the actual bundled video: "+character)
            let sources=try await controller.webView.evaluateJavaScript("document.querySelectorAll('.home-card-video[src]').length") as? Int
            XCTAssertEqual(sources,1)
            _ = try await controller.webView.evaluateJavaScript("document.querySelector('[data-video-character="+character+"]').click();void 0;")
            let stopped=try await controller.webView.evaluateJavaScript("document.querySelectorAll('.home-card-video[src]').length") as? Int
            XCTAssertEqual(stopped,0)
        }
        _ = try await controller.webView.evaluateJavaScript("HomeCardVideos.setCovered(true);void 0;")

    }
}

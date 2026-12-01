import XCTest
import AVFoundation
import WebKit
@testable import EmptyBox

final class BackgroundMusicTests:XCTestCase {
    @MainActor func testBundledTracksContinueAcrossMetadataAndSharedPlaybackSession() async throws {
        let music=BackgroundMusicService(),metadata=MediaPlaybackService()
        let files=["01_infer.mp3","02_question.mp3","03_romantic.mp3"]
        let root=try XCTUnwrap(Bundle.main.resourceURL?.appendingPathComponent("Web/Companion/bgm"))
        let available=try FileManager.default.contentsOfDirectory(atPath:root.path).filter{$0.hasSuffix(".mp3")}.sorted()
        XCTAssertEqual(available.count,30)
        // Real bundled audio, not mocked playback events or a duration-only check.
        for file in files {
            let started=try music.play(file:file,volume:0.25)
            XCTAssertFalse(started["paused"] as? Bool ?? true)
            try await Task.sleep(nanoseconds:1_300_000_000)
            let before=music.snapshot["elapsed"] as? Double ?? 0
            XCTAssertGreaterThan(before,0.4,file)
            for _ in 0..<8 {try metadata.update(["title":"进度上报","playing":true,"elapsed":before])}
            try AudioPlaybackSession.activate() // same path as voice playback, no category switch
            try await Task.sleep(nanoseconds:1_300_000_000)
            let after=music.snapshot
            XCTAssertFalse(after["paused"] as? Bool ?? true,file)
            XCTAssertGreaterThan(after["elapsed"] as? Double ?? 0,before+0.5,file)
        }
        _ = try music.command(["command":"volume","volume":0.0])
        XCTAssertEqual(music.snapshot["volume"] as? Double ?? -1,0,accuracy:0.001)
        music.pause();XCTAssertTrue(music.snapshot["paused"] as? Bool ?? false)
    }
    @MainActor func testRepeatAndSameTrackResumePreservePlaybackPosition() async throws {
        let music=BackgroundMusicService()
        let root=try XCTUnwrap(Bundle.main.resourceURL?.appendingPathComponent("Web/Companion/bgm"))
        let file=try XCTUnwrap(FileManager.default.contentsOfDirectory(atPath:root.path).filter{$0.hasSuffix(".mp3")}.sorted().first)
        let start=try music.play(file:file,volume:0.2)
        let duration=try XCTUnwrap(start["duration"] as? Double)
        _ = try music.command(["command":"seek","time":duration-0.3])
        try await Task.sleep(nanoseconds:1_000_000_000)
        XCTAssertFalse(music.snapshot["paused"] as? Bool ?? true)
        XCTAssertLessThan(music.snapshot["elapsed"] as? Double ?? duration,2)
        music.pause();let position=music.snapshot["elapsed"] as? Double ?? 0
        _ = try music.play(file:file,volume:0.2)
        XCTAssertGreaterThanOrEqual(music.snapshot["elapsed"] as? Double ?? 0,position-0.05)
        music.pause()
    }
    func testBundledMusicRejectsTraversalAndUnknownFiles(){
        XCTAssertThrowsError(try BackgroundMusicService.bundledURL(file:"../Info.plist"))
        XCTAssertThrowsError(try BackgroundMusicService.bundledURL(file:"missing.mp3"))
    }
    @MainActor func testRealFileChatBGMContinuesAfterVoiceStopAndMetadata() async throws {
        let seed:[String:Any]=["settings":["proactive":false,"profile":["onboarded":true,"names":["load":"测试"]],"companionProfile":["proactive":false,"proactiveCalls":false,"sleepReminder":false]]]
        let controller=WebViewController(companionRoute:"chat-load",seed:seed,ephemeral:true)
        controller.loadViewIfNeeded()
        var ready=false
        for _ in 0..<70 {
            if (try? await controller.webView.evaluateJavaScript("window.__companionRouteReady===true&&typeof window.__iosBgmState==='function'")) as? Bool == true {ready=true;break}
            try await Task.sleep(nanoseconds:200_000_000)
        }
        XCTAssertTrue(ready)
        _ = try await controller.webView.evaluateJavaScript("document.getElementById('musicBtn').click();document.querySelector('#musicList .music-item').click();")
        try await Task.sleep(nanoseconds:1_500_000_000)
        let before=try await controller.webView.evaluateJavaScript("document.getElementById('bgm').currentTime") as? Double ?? 0
        XCTAssertGreaterThan(before,0.3)
        _ = try await controller.webView.evaluateJavaScript("IOSCompanion.request('voice.stop');for(let i=0;i<8;i++)IOSCompanion.request('media.state',{title:'回归',playing:true,elapsed:1});void 0;")
        try await Task.sleep(nanoseconds:1_500_000_000)
        let state=try await controller.webView.evaluateJavaScript("({elapsed:document.getElementById('bgm').currentTime,paused:document.getElementById('bgm').paused})") as? [String:Any]
        XCTAssertFalse(state?["paused"] as? Bool ?? true)
        XCTAssertGreaterThan(state?["elapsed"] as? Double ?? 0,before+0.5)
        _ = try await controller.webView.evaluateJavaScript("document.getElementById('bgm').pause();")
    }
    @MainActor func testPauseFreezesAllThreeDecodedTracksAndDoesNotResumeOnSessionActivation() async throws {
        let music=BackgroundMusicService()
        defer { music.stop() }
        for file in ["01_infer.mp3","02_question.mp3","03_romantic.mp3"] {
            _ = try music.play(file:file,volume:0.2)
            try await Task.sleep(nanoseconds:800_000_000)
            music.pause()
            let paused=music.snapshot["elapsed"] as? Double ?? -1
            XCTAssertGreaterThan(paused,0.2)
            try AudioPlaybackSession.activate()
            try await Task.sleep(nanoseconds:1_100_000_000)
            XCTAssertTrue(music.snapshot["paused"] as? Bool ?? false)
            XCTAssertEqual(music.snapshot["elapsed"] as? Double ?? -2,paused,accuracy:0.04)
        }
    }
    @MainActor func testOnlyOneBackgroundMusicOwnerCanPlayAndClosedOwnerCannotRemainAudible() async throws {
        let old=BackgroundMusicService(),next=BackgroundMusicService()
        defer {old.stop();next.stop()}
        _ = try old.play(file:"01_infer.mp3",volume:0.2)
        try await Task.sleep(nanoseconds:600_000_000)
        _ = try next.play(file:"02_question.mp3",volume:0.2)
        let oldPosition=old.snapshot["elapsed"] as? Double ?? -1
        next.pause()
        let nextPosition=next.snapshot["elapsed"] as? Double ?? -1
        try await Task.sleep(nanoseconds:1_100_000_000)
        XCTAssertTrue(old.snapshot["paused"] as? Bool ?? false)
        XCTAssertTrue(next.snapshot["paused"] as? Bool ?? false)
        XCTAssertEqual(old.snapshot["elapsed"] as? Double ?? -2,oldPosition,accuracy:0.04)
        XCTAssertEqual(next.snapshot["elapsed"] as? Double ?? -2,nextPosition,accuracy:0.04)
        old.stop()
        XCTAssertEqual(old.snapshot["duration"] as? Double,0)
    }
    @MainActor func testRealThreeCharacterPauseButtonFreezesPlaybackAndCloseReleasesController() async throws {
        for character in ["load","zj","lc"] {
            let seed:[String:Any]=["settings":["proactive":false,"profile":["onboarded":true,"names":["load":"测试"]],"companionProfile":["proactive":false,"proactiveCalls":false,"sleepReminder":false]]]
            var controller:WebViewController?=WebViewController(companionRoute:"chat-"+character,seed:seed,ephemeral:true)
            weak var released=controller
            controller?.loadViewIfNeeded()
            var ready=false
            for _ in 0..<80 {
                if (try? await controller!.webView.evaluateJavaScript("window.__companionRouteReady===true&&typeof window.__iosBgmState==='function'")) as? Bool == true {ready=true;break}
                try await Task.sleep(nanoseconds:200_000_000)
            }
            XCTAssertTrue(ready,character)
            _ = try await controller!.webView.evaluateJavaScript("document.getElementById('musicBtn').click();document.querySelector('#musicList .music-item').click();")
            try await Task.sleep(nanoseconds:900_000_000)
            _ = try await controller!.webView.evaluateJavaScript("document.getElementById('bgmToggle').click();")
            try await Task.sleep(nanoseconds:300_000_000)
            let position=try await controller!.webView.evaluateJavaScript("document.getElementById('bgm').currentTime") as? Double ?? -1
            XCTAssertGreaterThan(position,0.1,character)
            try await Task.sleep(nanoseconds:1_200_000_000)
            let state=try await controller!.webView.evaluateJavaScript("({elapsed:document.getElementById('bgm').currentTime,paused:document.getElementById('bgm').paused,muted:document.getElementById('bgm').muted,label:document.getElementById('bgmToggle').textContent})") as? [String:Any]
            XCTAssertTrue(state?["paused"] as? Bool ?? false,character)
            XCTAssertTrue(state?["muted"] as? Bool ?? false,character)
            XCTAssertEqual(state?["elapsed"] as? Double ?? -2,position,accuracy:0.04,character)
            XCTAssertEqual(state?["label"] as? String,"播放")
            _ = try await controller!.webView.evaluateJavaScript("document.getElementById('bgmToggle').click();")
            try await Task.sleep(nanoseconds:650_000_000)
            let resumed=try await controller!.webView.evaluateJavaScript("document.getElementById('bgm').currentTime") as? Double ?? 0
            XCTAssertGreaterThan(resumed,position+0.15,character)
            _ = try await controller!.webView.evaluateJavaScript("IOSCompanion.close();void 0;")
            try await Task.sleep(nanoseconds:300_000_000)
            XCTAssertTrue(controller!.companionClosed)
            _ = try await controller!.webView.evaluateJavaScript("window.__closedBGMError='';IOSCompanion.request('bgm.play',{file:'01_infer.mp3'}).catch(e=>window.__closedBGMError=e.message);void 0;")
            try await Task.sleep(nanoseconds:250_000_000)
            let error=try await controller!.webView.evaluateJavaScript("window.__closedBGMError") as? String ?? ""
            XCTAssertTrue(error.contains("页面已关闭"),error)
            controller=nil
            try await Task.sleep(nanoseconds:300_000_000)
            XCTAssertNil(released,"Closed WKWebView must release its controller and players")
        }
    }

}

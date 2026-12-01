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
}

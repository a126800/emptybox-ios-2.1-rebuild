import XCTest
import WebKit
@testable import EmptyBox

final class SpeechLatencyTests:XCTestCase {
    @MainActor func testRealWKWebViewSpeechLookaheadNeverPlaysBeforeDisplayAndCancelsStaleWork() async throws {
        let controller=WebViewController(ephemeral:true);controller.loadViewIfNeeded()
        var ready=false
        for _ in 0..<80 {
            if (try? await controller.webView.evaluateJavaScript("typeof window.SpeechPipeline==='object'")) as? Bool == true {ready=true;break}
            try await Task.sleep(nanoseconds:150_000_000)
        }
        XCTAssertTrue(ready);guard ready else{return}
        let setup="""
        window.__speechEvents=[];window.__speechTranslate={};window.__speechSynth={};window.__speechPlayback=[];
        window.__speechEngine=SpeechPipeline.create({translate:line=>{__speechEvents.push('translate:'+line);return new Promise(resolve=>__speechTranslate[line]=resolve);},synthesize:(cid,text)=>{__speechEvents.push('tts:'+text);return new Promise(resolve=>__speechSynth[text]=resolve);},play:audio=>{__speechEvents.push('play:'+audio);return new Promise(resolve=>__speechPlayback.push(resolve));}});
        window.__speechJob=__speechEngine.prepare('load',['first','second','third'],'explicit-fixture');void 0;
        """
        _ = try await controller.webView.evaluateJavaScript(setup)
        let initial=try await controller.webView.evaluateJavaScript("window.__speechEvents") as? [String] ?? []
        XCTAssertEqual(initial,["translate:first","translate:second"])
        _ = try await controller.webView.evaluateJavaScript("__speechTranslate.first('ja-first');__speechTranslate.second('ja-second');void 0;")
        try await Task.sleep(nanoseconds:60_000_000)
        _ = try await controller.webView.evaluateJavaScript("__speechSynth['ja-first']('audio-first');__speechSynth['ja-second']('audio-second');void 0;")
        let before=try await controller.webView.evaluateJavaScript("__speechEvents.filter(e=>e.startsWith('play:')).length") as? Int
        XCTAssertEqual(before,0,"Prefetch is silent until the existing subtitle display completes")
        _ = try await controller.webView.evaluateJavaScript("__speechJob.play();void 0;")
        try await Task.sleep(nanoseconds:60_000_000)
        let first=try await controller.webView.evaluateJavaScript("__speechEvents.filter(e=>e.startsWith('play:'))") as? [String]
        XCTAssertEqual(first,["play:audio-first"])
        _ = try await controller.webView.evaluateJavaScript("__speechPlayback.shift()();void 0;")
        try await Task.sleep(nanoseconds:60_000_000)
        let second=try await controller.webView.evaluateJavaScript("__speechEvents.filter(e=>e.startsWith('play:'))") as? [String]
        XCTAssertEqual(second,["play:audio-first","play:audio-second"])
        _ = try await controller.webView.evaluateJavaScript("__speechEngine.stop();__speechPlayback.shift()();__speechTranslate.third('ja-third');void 0;")
        try await Task.sleep(nanoseconds:60_000_000)
        let stale=try await controller.webView.evaluateJavaScript("__speechEvents.includes('tts:ja-third')") as? Bool
        XCTAssertEqual(stale,false,"Stopped generations must never synthesize or play old pending text")
    }
    func testSpeechProviderQualityAndVoicesAreUnchanged() throws {
        for voice in MiniMaxSpeech.voices {
            let request=try MiniMaxSpeech.request(["key":"fixture-only","text":"こんにちは","voice":voice,"region":"cn"])
            let body=try XCTUnwrap(JSONSerialization.jsonObject(with:try XCTUnwrap(request.httpBody)) as? [String:Any])
            XCTAssertEqual(body["model"] as? String,"speech-02-hd")
            let settings=try XCTUnwrap(body["audio_setting"] as? [String:Any])
            XCTAssertEqual(settings["sample_rate"] as? Int,44100)
            XCTAssertEqual(settings["bitrate"] as? Int,256000)
            XCTAssertEqual((body["voice_setting"] as? [String:Any])?["voice_id"] as? String,voice)
        }
    }
}

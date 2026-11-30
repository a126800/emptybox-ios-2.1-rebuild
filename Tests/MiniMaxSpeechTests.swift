import XCTest
@testable import EmptyBox

final class MiniMaxSpeechTests:XCTestCase {
    func testAuthorizationRegionAndJapaneseCast()throws{
        for (region,host) in [("cn","api.minimaxi.com"),("global","api.minimax.io")]{
            for voice in MiniMaxSpeech.voices{
                let req=try MiniMaxSpeech.request(["key":"  Bearer fixture-only  ","text":"こんにちは","voice":voice,"region":region])
                XCTAssertEqual(req.url?.host,host);XCTAssertEqual(req.httpMethod,"POST")
                XCTAssertEqual(req.value(forHTTPHeaderField:"Authorization"),"Bearer fixture-only")
                let data=try XCTUnwrap(req.httpBody)
                let body=try XCTUnwrap(try JSONSerialization.jsonObject(with:data) as? [String:Any])
                XCTAssertEqual(body["language_boost"] as? String,"Japanese")
                XCTAssertEqual(body["output_format"] as? String,"hex")
                XCTAssertEqual((body["voice_setting"] as? [String:Any])?["voice_id"] as? String,voice)
            }
        }
    }
    func testMissingAndInvalidInputsRejectBeforeNetwork(){
        XCTAssertThrowsError(try MiniMaxSpeech.request(["key":"","text":"hello"]))
        XCTAssertThrowsError(try MiniMaxSpeech.request(["key":"fixture\r\nInjected: test","text":"hello"]))
        XCTAssertThrowsError(try MiniMaxSpeech.request(["key":"fixture\tInjected","text":"hello"]))
        XCTAssertThrowsError(try MiniMaxSpeech.request(["key":"fixture","text":"hello","region":"unknown"]))
        XCTAssertThrowsError(try MiniMaxSpeech.request(["key":"fixture","text":"hello","voice":"Japanese_Anime"]))
        XCTAssertThrowsError(try MiniMaxSpeech.request(["key":"fixture","text":""]))
    }
    func testProviderStatusAndMalformedAudioAreRejected()throws{
        let auth=Data(#"{"base_resp":{"status_code":1004,"status_msg":"login fail"}}"#.utf8)
        XCTAssertThrowsError(try MiniMaxSpeech.audio(auth,status:200)){XCTAssertTrue($0.localizedDescription.contains("鉴权"))}
        for hex in ["0","zz","", "0g"]{
            let data=try JSONSerialization.data(withJSONObject:["base_resp":["status_code":0],"data":["audio":hex]])
            XCTAssertThrowsError(try MiniMaxSpeech.audio(data,status:200))
        }
        XCTAssertThrowsError(try MiniMaxSpeech.audio(Data("invalid".utf8),status:502))
        XCTAssertThrowsError(try MiniMaxSpeech.audio(auth,status:401))
    }
    func testValidHexBytesDecodeExactly()throws{
        let bytes=try MiniMaxSpeech.audio(Data(#"{"base_resp":{"status_code":0},"data":{"audio":"494433ff00AB"}}"#.utf8),status:200)
        XCTAssertEqual(bytes,Data([0x49,0x44,0x33,0xff,0x00,0xab]))
    }
}

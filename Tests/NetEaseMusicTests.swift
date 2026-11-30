import XCTest
import WebKit
@testable import EmptyBox

final class NetEaseMusicTests:XCTestCase {
    @MainActor func testOfficialLoginAdapterIsBundledAndOnlyChangesLayout()throws{
        let url=try XCTUnwrap(Bundle.main.url(forResource:"netease-login",withExtension:"js"))
        let script=try String(contentsOf:url,encoding:.utf8)
        XCTAssertFalse(script.contains("document.cookie"));XCTAssertFalse(script.contains(".value"))
        let web=WKWebView(),done=expectation(description:"Login adapter opens one official control on a fixture page")
        let navigation=NetEaseFixtureNavigation()
        navigation.finished={
            web.evaluateJavaScript(script){_,error in
                XCTAssertNil(error)
                web.evaluateJavaScript("({opened:window.clicks,style:!!document.getElementById('emptybox-login-layout'),viewport:document.querySelector('meta[name=viewport]').content})"){value,error in
                    XCTAssertNil(error);let result=value as? [String:Any]
                    XCTAssertEqual(result?["opened"] as? Int,1);XCTAssertEqual(result?["style"] as? Bool,true)
                    XCTAssertEqual(result?["viewport"] as? String,"width=device-width, initial-scale=1");done.fulfill()
                }
            }
        }
        web.navigationDelegate=navigation
        web.loadHTMLString("<html><head></head><body><div class='m-tophead'><a data-action='login' onclick='window.clicks=(window.clicks||0)+1'>登录</a></div></body></html>",baseURL:URL(string:"https://music.163.com/"))
        wait(for:[done],timeout:10)
        withExtendedLifetime(navigation){}
    }
    func testFavoritesMustBelongToLoggedInAccount(){
        let rows:[[String:Any]]=[["id":1,"specialType":5,"userId":100],["id":2,"specialType":0,"userId":200],["id":3,"specialType":5,"userId":200]]
        XCTAssertEqual((NetEaseMusicService.likedPlaylist(rows,user:"200")?["id"] as? Int),3)
        XCTAssertNil(NetEaseMusicService.likedPlaylist(rows,user:"300"))
    }
    func testSongMappingSupportsBothProviderModels(){
        let song=NetEaseMusicService.song(["id":123,"name":"歌曲","ar":[["name":"歌手"]],"al":["name":"专辑","picUrl":"http://p1.music.126.net/cover.jpg"],"dt":180000])
        XCTAssertEqual(song?["id"] as? String,"123");XCTAssertEqual(song?["artist"] as? String,"歌手")
        XCTAssertEqual(song?["cover"] as? String,"https://p1.music.126.net/cover.jpg")
        XCTAssertNil(NetEaseMusicService.song(["id":1]))
    }
    func testOnlyProviderAudioDomainsAllowed(){
        XCTAssertTrue(NetEaseMusicService.allowedAudioURL(URL(string:"https://m801.music.126.net/song.mp3")!))
        XCTAssertFalse(NetEaseMusicService.allowedAudioURL(URL(string:"https://music.126.net.attacker.invalid/song.mp3")!))
        XCTAssertFalse(NetEaseMusicService.allowedAudioURL(URL(string:"file:///song.mp3")!))
    }
    func testOnlyMusicAuthenticationCookiesAreSelected(){
        func cookie(_ domain:String,_ name:String)->HTTPCookie{HTTPCookie(properties:[.domain:domain,.path:"/",.name:name,.value:"fixture"])!}
        XCTAssertTrue(NetEaseMusicService.isMusicCookie(cookie(".music.163.com","MUSIC_U")))
        XCTAssertTrue(NetEaseMusicService.isMusicCookie(cookie(".163.com","MUSIC_U")))
        XCTAssertFalse(NetEaseMusicService.isMusicCookie(cookie(".163.com","unrelated-mail-session")))
        XCTAssertFalse(NetEaseMusicService.isMusicCookie(cookie("music.163.com.invalid","MUSIC_U")))
    }
    @MainActor func testFavoritesPipelinePreservesOrderAndCompletesMissingDetails(){
        let config=URLSessionConfiguration.ephemeral;config.protocolClasses=[NetEaseFixtureProtocol.self]
        let service=NetEaseMusicService(session:URLSession(configuration:config),cookies:{$0([])})
        let done=expectation(description:"Fixture account -> favorites -> missing song details")
        NetEaseFixtureProtocol.mode="favorites"
        service.favorites{result in
            switch result{
            case .success(let value):
                let tracks=value["tracks"] as? [[String:Any]] ?? []
                XCTAssertEqual(tracks.compactMap{$0["id"] as? String},["2","1"])
                XCTAssertEqual(value["total"] as? Int,2)
                XCTAssertEqual((value["account"] as? [String:Any])?["userId"] as? String,"200")
                XCTAssertNil(value["cookie"])
            case .failure(let error):XCTFail(error.localizedDescription)
            };done.fulfill()
        }
        wait(for:[done],timeout:10)
    }
    @MainActor func testExpiredAccountAndRestrictedAudioReturnErrors(){
        let config=URLSessionConfiguration.ephemeral;config.protocolClasses=[NetEaseFixtureProtocol.self]
        let service=NetEaseMusicService(session:URLSession(configuration:config),cookies:{$0([])})
        let expired=expectation(description:"No account is not a login success")
        NetEaseFixtureProtocol.mode="expired"
        service.account{result in if case .success=result{XCTFail("Expired account accepted")};expired.fulfill()}
        wait(for:[expired],timeout:5)
        let restricted=expectation(description:"Missing playable URL is not replaced")
        service.playable(id:"123"){result in if case .success=result{XCTFail("Unavailable song accepted")};restricted.fulfill()}
        wait(for:[restricted],timeout:5)
    }
}

private final class NetEaseFixtureNavigation:NSObject,WKNavigationDelegate {
    var finished:(()->Void)?
    func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!){let callback=finished;finished=nil;callback?()}
}

/// Explicit responses exercise the real parser and request chain, not a live account.
private final class NetEaseFixtureProtocol:URLProtocol {
    static var mode="favorites"
    override class func canInit(with request:URLRequest)->Bool{request.url?.host=="music.163.com"}
    override class func canonicalRequest(for request:URLRequest)->URLRequest{request}
    override func startLoading(){
        let payload:[String:Any]
        switch request.url?.path ?? ""{
        case "/api/nuser/account/get":payload=Self.mode=="expired" ? ["code":200,"profile":NSNull()]:["code":200,"profile":["userId":200,"nickname":"fixture-user"]]
        case "/api/user/playlist":payload=["code":200,"playlist":[["id":10,"specialType":5,"userId":100],["id":20,"specialType":5,"userId":200]],"more":false]
        case "/api/v6/playlist/detail":payload=["code":200,"playlist":["name":"fixture-favorites","trackIds":[["id":2],["id":1]],"tracks":[["id":1,"name":"first"]]]]
        case "/api/song/detail":payload=["code":200,"songs":[["id":2,"name":"second"]]]
        case "/api/song/enhance/player/url":payload=["code":200,"data":[["id":123,"url":NSNull(),"code":-110]]]
        default:payload=["code":404]
        }
        do{
            let data=try JSONSerialization.data(withJSONObject:payload)
            client?.urlProtocol(self,didReceive:HTTPURLResponse(url:request.url!,statusCode:200,httpVersion:nil,headerFields:["Content-Type":"application/json"])!,cacheStoragePolicy:.notAllowed)
            client?.urlProtocol(self,didLoad:data);client?.urlProtocolDidFinishLoading(self)
        }catch{client?.urlProtocol(self,didFailWithError:error)}
    }
    override func stopLoading(){}
}

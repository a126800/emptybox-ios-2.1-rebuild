import XCTest
import UIKit
import WebKit
@testable import EmptyBox

final class LudoTests:XCTestCase {
    @MainActor func testActualWKWebViewGameNamespacePersistsAndRestoresWithoutTouchingChats() async throws {
        let directory=FileManager.default.temporaryDirectory.appendingPathComponent("ludo-native-"+UUID().uuidString)
        let store=DurableStateStore(directory:directory)
        defer{try? FileManager.default.removeItem(at:directory)}
        let scene=try XCTUnwrap(UIApplication.shared.connectedScenes.compactMap{$0 as? UIWindowScene}.first)
        let previous=scene.windows.first(where:{$0.isKeyWindow}),host=UIWindow(windowScene:scene)
        defer{host.isHidden=true;host.rootViewController=nil;previous?.makeKeyAndVisible()}
        var controller=WebViewController(ephemeral:true,stateStore:store);host.rootViewController=controller;host.makeKeyAndVisible();controller.loadViewIfNeeded()
        var ready=false
        for _ in 0..<100 {if (try? await controller.webView.evaluateJavaScript("typeof LudoView==='object'")) as? Bool == true {ready=true;break};try await Task.sleep(nanoseconds:100_000_000)}
        XCTAssertTrue(ready);guard ready else{return}
        let saved=try await controller.webView.evaluateJavaScript(#"""
        (()=>{Store.state.chats={load:[{role:'user',text:'PRIVATE_CHAT_FIXTURE'}]};let game=LudoEngine.initial();game=LudoEngine.roll(game,'you',6);game=LudoEngine.move(game,'you',0);LudoStore.write(game);return {id:game.id,turn:game.turn,phase:game.phase,position:game.players[0].tokens[0],chat:Store.state.chats.load[0].text};})()
        """#) as? [String:Any]
        XCTAssertEqual(saved?["turn"] as? Int,0);XCTAssertEqual(saved?["phase"] as? String,"roll");XCTAssertEqual(saved?["position"] as? Int,0);XCTAssertEqual(saved?["chat"] as? String,"PRIVATE_CHAT_FIXTURE")
        let persisted=try XCTUnwrap(try store.read().value);XCTAssertTrue(persisted.contains("ludoGame"));XCTAssertTrue(persisted.contains("PRIVATE_CHAT_FIXTURE"))
        controller=WebViewController(ephemeral:true,stateStore:store);host.rootViewController=controller;controller.loadViewIfNeeded()
        var restoredReady=false
        for _ in 0..<100 {if (try? await controller.webView.evaluateJavaScript("typeof LudoStore==='object'")) as? Bool == true {restoredReady=true;break};try await Task.sleep(nanoseconds:100_000_000)}
        XCTAssertTrue(restoredReady);guard restoredReady else{return}
        let restored=try await controller.webView.evaluateJavaScript("({game:LudoStore.read(),chat:Store.state.chats.load[0].text})") as? [String:Any]
        let game=try XCTUnwrap(restored?["game"] as? [String:Any]),players=try XCTUnwrap(game["players"] as? [[String:Any]])
        XCTAssertEqual(restored?["chat"] as? String,"PRIVATE_CHAT_FIXTURE");XCTAssertEqual(game["id"] as? String,saved?["id"] as? String);XCTAssertEqual(game["turn"] as? Int,0);XCTAssertEqual((players.first?["tokens"] as? [Int])?.first,0)
    }
    @MainActor func testNativeLudoEntryRulesAndMoveControlsAreReachable() async throws {
        let controller=WebViewController(ephemeral:true);controller.loadViewIfNeeded()
        var ready=false
        for _ in 0..<100 {if (try? await controller.webView.evaluateJavaScript("typeof LudoView==='object'&&document.querySelector('#ludo-entry')!==null")) as? Bool == true {ready=true;break};try await Task.sleep(nanoseconds:100_000_000)}
        XCTAssertTrue(ready);guard ready else{return}
        let result=try await controller.webView.evaluateJavaScript(#"""
        (()=>{const entry=document.querySelector('#ludo-entry');entry.click();const visible=!document.querySelector('#ludo-screen').hidden,rules=document.querySelector('#ludo-rules');document.querySelector('#ludo-rules-btn').click();const rulesVisible=rules.open&&rules.textContent.includes('终点跑道');rules.close();document.querySelector('#ludo-roll').click();let game=LudoEngine.roll(LudoEngine.initial(),'you',6);game=LudoEngine.move(game,'you',0);LudoStore.write(game);return {visible,rulesVisible,board:document.querySelectorAll('.ludo-cell').length,goalCells:document.querySelectorAll('.ludo-cell[class*=goal-]').length,playerControls:document.querySelectorAll('#ludo-target option').length,state:LudoStore.read()};})()
        """#) as? [String:Any]
        XCTAssertEqual(result?["visible"] as? Bool,true);XCTAssertEqual(result?["rulesVisible"] as? Bool,true);XCTAssertGreaterThanOrEqual(result?["board"] as? Int ?? 0,72);XCTAssertEqual(result?["goalCells"] as? Int,20);XCTAssertEqual(result?["playerControls"] as? Int,4)
        let saved=try XCTUnwrap(result?["state"] as? [String:Any]);XCTAssertEqual(saved["turn"] as? Int,0);XCTAssertEqual(saved["phase"] as? String,"roll")
    }
}

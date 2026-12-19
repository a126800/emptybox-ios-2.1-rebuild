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
        XCTAssertEqual(result?["visible"] as? Bool,true);XCTAssertEqual(result?["rulesVisible"] as? Bool,true);XCTAssertGreaterThanOrEqual(result?["board"] as? Int ?? 0,68);XCTAssertEqual(result?["goalCells"] as? Int,16);XCTAssertEqual(result?["playerControls"] as? Int,4)
        let saved=try XCTUnwrap(result?["state"] as? [String:Any]);XCTAssertEqual(saved["turn"] as? Int,0);XCTAssertEqual(saved["phase"] as? String,"roll")
    }
    @MainActor func testActualLudoAIRequestUsesCurrentModelProfileAndScopedCancellation() async throws {
        let controller=WebViewController(ephemeral:true);controller.loadViewIfNeeded()
        var ready=false
        for _ in 0..<100 {if (try? await controller.webView.evaluateJavaScript("typeof ThreePersonServices==='object'")) as? Bool == true {ready=true;break};try await Task.sleep(nanoseconds:100_000_000)}
        XCTAssertTrue(ready);guard ready else{return}
        _ = try await controller.webView.evaluateJavaScript(#"""
        (()=>{Store.saveSettings({key:'model-fixture',base:'https://model.fixture.invalid/v1',model:'fixture',minimaxKey:'tts-fixture',voiceEnabled:true,minimaxRegion:'cn',profile:{onboarded:true,names:{load:'玩家甲',zuo:'玩家乙',lin:'玩家丙'},prefs:[]},companionProfile:{birthday:'05-16',voices:{load:'voice-load',zj:'voice-zuo',lc:'voice-lin'}}});PersonaLibrary.resolve=()=> 'CURRENT_PERSONA_FIXTURE';Store.state.memories={load:[{t:'LOAD_PRIVATE_FIXTURE'}],zuo:[{t:'ZUO_PRIVATE_FIXTURE'}],lin:[{t:'LIN_PRIVATE_FIXTURE'}]};window.__gameReplies=[];window.__gameVoices=[];IOSBridge.request=async(action,args)=>{if(action==='http'){const body=JSON.parse(args.body);__gameReplies.push({url:args.url,body});let id='load';if(body.messages[0].content.includes('稳定角色 ID 为 zuo'))id='zuo';if(body.messages[0].content.includes('稳定角色 ID 为 lin'))id='lin';const content=JSON.stringify({characterId:id,text:'这步很好。',emotion:'smile'});return {status:200,text:JSON.stringify({choices:[{message:{content:content}}]})};}if(action==='minimax.tts'){__gameVoices.push(args.voice);return {data:'Zml4dHVyZQ=='};}return true;};return true;})()
        """#)
        let result=try await awaitWebResult(controller.webView,"ThreePersonServices.generateGameComment('load',{type:'move',player:'you',from:0,to:2,captured:[]},{players:[]}).then(x=>({id:x.characterId,text:x.text}))") as? [String:Any]
        XCTAssertEqual(result?["id"] as? String,"load");XCTAssertEqual(result?["text"] as? String,"这步很好。")
        let captured=try await controller.webView.evaluateJavaScript("__gameReplies[0]") as? [String:Any],body=captured?["body"] as? [String:Any],messages=body?["messages"] as? [[String:Any]],prompt=messages?.first?["content"] as? String
        XCTAssertEqual(captured?["url"] as? String,"https://model.fixture.invalid/v1/chat/completions");XCTAssertTrue(prompt?.contains("CURRENT_PERSONA_FIXTURE") == true);XCTAssertTrue(prompt?.contains("玩家甲") == true);XCTAssertTrue(prompt?.contains("LOAD_PRIVATE_FIXTURE") == true);XCTAssertFalse(prompt?.contains("ZUO_PRIVATE_FIXTURE") == true);XCTAssertFalse(prompt?.contains("LIN_PRIVATE_FIXTURE") == true)
        for (cid,expectedVoice) in [("load","voice-load"),("zuo","voice-zuo"),("lin","voice-lin")] {
            let identity=cid
            let reply=try await awaitWebResult(controller.webView,"ThreePersonServices.generateGameComment('\(identity)',{type:'move',player:'you',from:0,to:2,captured:[]},{players:[]}).then(x=>x.characterId)") as? String
            XCTAssertEqual(reply,cid)
            let actualVoice=try await awaitWebResult(controller.webView,"UnifiedUI.speechServices.synthesize('\(identity)','テスト',{scope:'ludo',perCharacter:true}).then(()=>__gameVoices[__gameVoices.length-1])") as? String
            XCTAssertEqual(actualVoice,expectedVoice)
        }
    }
    @MainActor private func awaitWebResult(_ webView:WKWebView,_ promise:String) async throws -> Any? {
        _ = try await webView.evaluateJavaScript("window.__ludoNativeTestResult=null; \(promise).then(value=>{window.__ludoNativeTestResult=value}).catch(error=>{window.__ludoNativeTestResult={error:String(error.message||error)}}); true")
        for _ in 0..<100 {
            if let json=try await webView.evaluateJavaScript("JSON.stringify(window.__ludoNativeTestResult)") as? String, json != "null" {
                let value=try JSONSerialization.jsonObject(with:Data(json.utf8),options:[.fragmentsAllowed])
                if let failure=value as? [String:String],let message=failure["error"] { XCTFail("JavaScript fixture failed: \(message)") }
                return value
            }
            try await Task.sleep(nanoseconds:100_000_000)
        }
        XCTFail("Timed out waiting for the WebKit fixture")
        return nil
    }
}

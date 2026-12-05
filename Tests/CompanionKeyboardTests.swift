import XCTest
import WebKit
@testable import EmptyBox

final class CompanionKeyboardTests: XCTestCase {
    @MainActor func testAllCharactersKeepArtworkFrameWhileNativeKeyboardGeometryChanges() async throws {
        let seed:[String:Any]=["settings":["proactive":false,"voiceEnabled":false,"profile":["onboarded":true,"names":["load":"测试"]],"companionProfile":["spriteFull":false,"proactive":false,"voiceEnabled":false,"proactiveCalls":false,"sleepReminder":false]],"memories":["load":[["t":"原记忆","ts":1]]]]
        let controller=WebViewController(companionRoute:"chat-load",seed:seed,ephemeral:true)
        controller.loadViewIfNeeded()
        var ready=false
        for _ in 0..<80 {
            if (try? await controller.webView.evaluateJavaScript("window.__companionRouteReady===true")) as? Bool == true {ready=true;break}
            try await Task.sleep(nanoseconds:150_000_000)
        }
        XCTAssertTrue(ready);guard ready else{return}
        let script = #"""
        (function(){
          const style=document.createElement('style');style.textContent='*,*::before,*::after{animation:none!important;transition:none!important}';document.head.appendChild(style);
          const results=[];
          for(const cid of ['load','zj','lc']){
            CompanionFeatures.state.profile.spriteFull=false;CompanionFeatures.openChat(cid);
            for(const full of [false,true]){
              if(full)document.getElementById('spriteMode').click();
              const metrics=()=>{const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {y:r.y,height:r.height,bottom:r.bottom}};return {stage:rect('.stage'),sprite:rect('#sprite'),input:rect('#input')}};
              __iosKeyboard({layoutHeight:896,height:0});const before=metrics();
              for(const height of [216,340,432,216,0]){
                __iosKeyboard({layoutHeight:896,height});const after=metrics();
                results.push({cid,full,keyboard:height,stageY:Math.abs(after.stage.y-before.stage.y),stageHeight:Math.abs(after.stage.height-before.stage.height),spriteY:Math.abs(after.sprite.y-before.sprite.y),spriteHeight:Math.abs(after.sprite.height-before.sprite.height),headVisible:after.sprite.y>=after.stage.y-1,inputVisible:after.input.bottom<=896-height+2});
              }
              if(full)document.getElementById('artExit').click();
            }
          }
          return results;
        })();
        """#
        let value=try await controller.webView.evaluateJavaScript(script)
        let rows=try XCTUnwrap(value as? [[String:Any]])
        XCTAssertEqual(rows.count,30)
        for row in rows {
            for key in ["stageY","stageHeight","spriteY","spriteHeight"] {
                XCTAssertLessThanOrEqual(try XCTUnwrap(row[key] as? Double),1,"\(row)")
            }
            XCTAssertEqual(row["headVisible"] as? Bool,true,"\(row)")
            XCTAssertEqual(row["inputVisible"] as? Bool,true,"\(row)")
        }
    }
}
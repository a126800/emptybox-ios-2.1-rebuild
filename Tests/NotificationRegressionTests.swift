import XCTest
import WebKit
@testable import EmptyBox

final class NotificationRegressionTests:XCTestCase {
    func testHolidayDateRequiresValidFutureTimestampInsteadOfImmediateFallback(){
        XCTAssertNil(NotificationService.scheduledDate(nil))
        XCTAssertNil(NotificationService.scheduledDate([:]))
        XCTAssertNil(NotificationService.scheduledDate("invalid"))
        let iso="2027-01-01T00:00:05.000+08:00"
        XCTAssertEqual(NotificationService.scheduledDate(iso)?.timeIntervalSince1970,1798732805)
    }
    @MainActor func testOpaqueFileListeningFrameCanRequestLoginWithoutParentAccess()throws{
        let controller=WebViewController(companionRoute:"listen",seed:["settings":["proactive":false,"profile":["onboarded":true,"names":["load":"测试"]],"companionProfile":["proactive":false,"sleepReminder":false,"proactiveCalls":false]]],ephemeral:true)
        controller.loadViewIfNeeded()
        let done=expectation(description:"Actual bundled file iframe native login relay")
        func probe(_ attempts:Int){
            controller.webView.evaluateJavaScript("!!(window.IOSBridge&&window.__testListenReady)"){value,_ in
                if value as? Bool != true&&attempts>0{DispatchQueue.main.asyncAfter(deadline:.now()+0.3){probe(attempts-1)};return}
                controller.webView.evaluateJavaScript("window.__loginRelayCalls=0;const original=IOSBridge.request;IOSBridge.request=(a,p)=>a==='netease.login'?(window.__loginRelayCalls++,Promise.resolve(false)):original(a,p);document.getElementById('listenFrame').contentWindow.postMessage({type:'test-request-login'},'*');") {_,error in
                    XCTAssertNil(error)
                    DispatchQueue.main.asyncAfter(deadline:.now()+1){
                        controller.webView.evaluateJavaScript("window.__loginRelayCalls"){value,error in XCTAssertNil(error);XCTAssertEqual(value as? Int,1);done.fulfill()}
                    }
                }
            }
        }
        // Only the fixture listener is injected into the subframe; the real relay handles the request.
        let setup="if(window.top!==window){window.addEventListener('message',e=>{if(e.data?.type==='test-request-login')IOSCompanion.request('netease.login').catch(()=>{});});window.parent.postMessage({type:'test-listen-ready'},'*');}else window.addEventListener('message',e=>{if(e.data?.type==='test-listen-ready')window.__testListenReady=true;});"
        controller.webView.configuration.userContentController.addUserScript(WKUserScript(source:setup,injectionTime:.atDocumentEnd,forMainFrameOnly:false))
        controller.webView.reload();probe(60)
        wait(for:[done],timeout:30)
    }
}

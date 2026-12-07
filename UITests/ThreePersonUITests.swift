import XCTest

final class ThreePersonUITests: XCTestCase {
    override func setUpWithError() throws {continueAfterFailure=false}
    func testLandscapeStageKeyboardAndReturnToPortrait() throws {
        let app=XCUIApplication();app.launchArguments=["--ui-test-character","load"];app.launch()
        defer{app.terminate()}
        let web=app.webViews["daily.web"]
        let back=web.buttons["返回"].firstMatch
        XCTAssertTrue(back.waitForExistence(timeout:30));back.tap()
        let entry=web.buttons.matching(NSPredicate(format:"label CONTAINS %@","三人修罗场")).firstMatch
        for _ in 0..<6 {if entry.exists&&entry.isHittable{break};web.swipeUp()}
        XCTAssertTrue(entry.waitForExistence(timeout:10));entry.tap()
        let input=web.textViews["对场景中的角色说话"].firstMatch
        XCTAssertTrue(input.waitForExistence(timeout:15))
        let landscape=XCTNSPredicateExpectation(predicate:NSPredicate { _,_ in app.frame.width > app.frame.height },object:app)
        XCTAssertEqual(XCTWaiter.wait(for:[landscape],timeout:12),.completed)
        var original:[String:CGRect]=[:]
        for name in ["Load","左见","林创"] {
            let actor=web.images[name+"立绘"].firstMatch
            XCTAssertTrue(actor.exists);original[name]=actor.frame
            XCTAssertGreaterThanOrEqual(actor.frame.minY,0);XCTAssertLessThanOrEqual(actor.frame.maxY,input.frame.minY)
        }
        let before=XCTAttachment(screenshot:XCUIScreen.main.screenshot());before.name="three-person-native-landscape";before.lifetime = .keepAlways;add(before)
        input.tap();XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout:10));input.typeText("keyboard\nmultiline")
        for name in ["Load","左见","林创"] {
            let frame=web.images[name+"立绘"].firstMatch.frame,prior=try XCTUnwrap(original[name])
            XCTAssertLessThan(abs(frame.minY-prior.minY),3);XCTAssertLessThan(abs(frame.height-prior.height),3)
        }
        XCTAssertLessThanOrEqual(input.frame.maxY,app.keyboards.firstMatch.frame.minY+3)
        web.buttons["收起键盘"].firstMatch.tap()
        web.buttons["结束"].firstMatch.tap()
        let portrait=XCTNSPredicateExpectation(predicate:NSPredicate { _,_ in app.frame.height > app.frame.width },object:app)
        XCTAssertEqual(XCTWaiter.wait(for:[portrait],timeout:12),.completed)
    }
}

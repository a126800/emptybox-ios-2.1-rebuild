import XCTest

final class KeyboardUITests: XCTestCase {
    override func setUpWithError() throws { continueAfterFailure = false }

    func testLoadKeyboardKeepsCharacterOnScreen() throws { try checkCharacter("load", name: "Load") }
    func testZuoKeyboardKeepsCharacterOnScreen() throws { try checkCharacter("zuo", name: "左见") }
    func testLinKeyboardKeepsCharacterOnScreen() throws { try checkCharacter("lin", name: "林创") }
    func testCompanionAllCharactersKeepComposerVisibleInSmallAndFullMode()throws{
        for name in ["Load","左见","林创"]{
            let app=XCUIApplication();app.terminate();app.launchArguments=["--ui-test-character","load"];app.launch()
            let daily=app.webViews["daily.web"]
            try returnToDailyHome(app, daily: daily)
            let chat=daily.buttons["与"+name+"聊天"].firstMatch
            // WKWebView may omit lower, offscreen cards from its accessibility snapshot.
            // Exercise the same real scroll a user needs before locating the third character.
            if !chat.waitForExistence(timeout:5) { daily.swipeUp() }
            XCTAssertTrue(chat.waitForExistence(timeout:20),app.debugDescription)
            if !chat.isHittable { daily.swipeUp() }
            XCTAssertTrue(chat.isHittable,app.debugDescription);chat.tap()
            let companion=app.webViews["companion.web"],input=companion.textViews.firstMatch
            XCTAssertTrue(input.waitForExistence(timeout:30));XCTAssertTrue(input.isHittable)
            let character=companion.images[name+"立绘"].firstMatch
            XCTAssertTrue(character.waitForExistence(timeout:10),app.debugDescription)
            let smallBefore=character.frame
            input.tap();XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout:10));input.typeText("small keyboard test")
            XCTAssertLessThan(abs(character.frame.minY-smallBefore.minY),3,"Small character moved when keyboard opened")
            XCTAssertLessThan(abs(character.frame.height-smallBefore.height),3,"Small character resized when keyboard opened")
            XCTAssertGreaterThanOrEqual(character.frame.minY,0,"Character head left the screen")
            XCTAssertLessThanOrEqual(input.frame.maxY,app.keyboards.firstMatch.frame.minY+3)
            screenshot(name+"-small-keyboard-character-fixed")
            let done=companion.buttons["收起聊天键盘"].firstMatch
            XCTAssertTrue(done.waitForExistence(timeout:5));done.tap()
            let closed=XCTNSPredicateExpectation(predicate:NSPredicate(format:"exists == false"),object:app.keyboards.firstMatch)
            XCTAssertEqual(XCTWaiter.wait(for:[closed],timeout:8),.completed)
            XCTAssertLessThan(input.frame.maxY,app.frame.maxY-20);screenshot(name+"-small-composer-visible")
            let mode=companion.buttons["切换人物全屏"].firstMatch
            XCTAssertTrue(mode.exists);mode.tap()
            let exit=companion.buttons["退出全屏"].firstMatch;XCTAssertTrue(exit.waitForExistence(timeout:10))
            XCTAssertTrue(input.isHittable);XCTAssertLessThan(input.frame.maxY,app.frame.maxY-20)
            let fullBefore=character.frame
            input.tap();XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout:10));input.typeText("visible input")
            XCTAssertLessThan(abs(character.frame.minY-fullBefore.minY),3,"Fullscreen character moved when keyboard opened")
            XCTAssertLessThan(abs(character.frame.height-fullBefore.height),3,"Fullscreen character resized when keyboard opened")
            XCTAssertLessThanOrEqual(input.frame.maxY,app.keyboards.firstMatch.frame.minY+3)
            screenshot(name+"-fullscreen-keyboard-composer-visible")
            exit.tap();XCTAssertTrue(companion.buttons["返回主页"].firstMatch.waitForExistence(timeout:20));app.terminate()
        }
    }

    func testCompanionEntryAndReturnPreserveOriginalApp() throws {
        let app=XCUIApplication();app.terminate();app.launchArguments=["--ui-test-character","load"];app.launch()
        let daily=app.webViews["daily.web"]
        try returnToDailyHome(app, daily: daily)
        let chat=daily.buttons["与Load聊天"].firstMatch
        XCTAssertTrue(chat.waitForExistence(timeout:20),app.debugDescription);chat.tap()
        let companion=app.webViews["companion.web"]
        XCTAssertTrue(companion.waitForExistence(timeout:35),app.debugDescription)
        if companion.buttons["退出全屏"].firstMatch.waitForExistence(timeout:3){companion.buttons["退出全屏"].firstMatch.tap()}
        let close=companion.buttons["返回主页"].firstMatch
        XCTAssertTrue(close.waitForExistence(timeout:20),app.debugDescription);screenshot("merged-home-chat")
        close.tap();XCTAssertTrue(daily.buttons["设置"].firstMatch.waitForExistence(timeout:20),app.debugDescription)
        daily.buttons["设置"].firstMatch.tap()
        let field=daily.secureTextFields.firstMatch
        XCTAssertTrue(field.waitForExistence(timeout:20),app.debugDescription);screenshot("unified-settings-native")
        app.terminate()
    }

    private func screenshot(_ name: String) {
        let attachment = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        attachment.name = name; attachment.lifetime = .keepAlways; add(attachment)
    }
    private func returnToDailyHome(_ app: XCUIApplication, daily: XCUIElement) throws {
        let home = daily.staticTexts["今天，想和谁在一起？"].firstMatch
        let back = daily.buttons["返回"].firstMatch
        XCTAssertTrue(back.waitForExistence(timeout:30),app.debugDescription)
        // Wait for the actual home surface instead of assuming the first tap was processed.
        for _ in 0..<3 {
            if home.exists { return }
            if back.exists && back.isHittable { back.tap() }
            if home.waitForExistence(timeout:5) { return }
        }
        XCTAssertTrue(home.exists,app.debugDescription)
    }
    private func checkCharacter(_ id: String, name: String) throws {
        let app = XCUIApplication()
        app.terminate()
        app.launchArguments = ["--ui-test-character", id]
        app.launch()
        let character = app.webViews.images[name + "立绘"].firstMatch
        XCTAssertTrue(character.waitForExistence(timeout: 25), app.debugDescription)
        let input = app.webViews.textFields["聊天输入"].firstMatch
        let advance = app.webViews.buttons["继续对话"].firstMatch
        sleep(2)
        for _ in 0..<4 {
            if input.exists && input.isHittable { break }
            if advance.exists { advance.tap() }
            usleep(300000)
        }
        XCTAssertTrue(input.waitForExistence(timeout: 5))
        XCTAssertTrue(input.isHittable)
        let before = character.frame
        screenshot(id + "-before-keyboard")
        input.tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 8), "Software keyboard did not open")
        input.typeText("keyboard test")
        sleep(1)
        screenshot(id + "-keyboard-open")
        let during = character.frame
        XCTAssertGreaterThan(during.maxY, 100, "Character moved entirely above the screen")
        XCTAssertGreaterThanOrEqual(during.minY, 0, "Character top moved above the screen")
        XCTAssertLessThan(abs(during.minY - before.minY), 12, "Character shifted when the keyboard opened")
        XCTAssertLessThan(abs(during.height - before.height), 12, "Character resized when the keyboard opened")
        XCTAssertLessThanOrEqual(input.frame.maxY, app.keyboards.firstMatch.frame.minY + 3, "Input is behind keyboard")
        let done = app.webViews.buttons["收起键盘"].firstMatch
        XCTAssertTrue(done.exists); done.tap()
        let closed = XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: app.keyboards.firstMatch)
        XCTAssertEqual(XCTWaiter.wait(for: [closed], timeout: 8), .completed)
        sleep(1)
        XCTAssertLessThan(abs(character.frame.minY - before.minY), 12)
        screenshot(id + "-keyboard-closed")
        app.terminate()
    }
}

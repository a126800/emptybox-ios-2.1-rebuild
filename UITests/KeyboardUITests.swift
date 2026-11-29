import XCTest

final class KeyboardUITests: XCTestCase {
    func testIncrementalToolsOpenAndReturnWithoutReplacingOriginal() throws {
        let app=XCUIApplication();app.terminate();app.launchArguments=["--ui-test-character","load"];app.launch()
        let daily=app.webViews["emptybox.daily.web"]
        let back=daily.buttons["返回"].firstMatch
        XCTAssertTrue(back.waitForExistence(timeout:25));back.tap()
        let entry=daily.buttons["陪伴功能"].firstMatch
        XCTAssertTrue(entry.waitForExistence(timeout:30),app.debugDescription);entry.tap()
        let companion=app.webViews["emptybox.companion.web"]
        XCTAssertTrue(companion.waitForExistence(timeout:40),app.debugDescription)
        let tools=companion.buttons["聊天工具"].firstMatch
        XCTAssertTrue(tools.waitForExistence(timeout:40),app.debugDescription)
        for _ in 0..<3{if tools.isHittable{break};app.swipeUp()}
        tools.tap()
        let persona=companion.buttons["人格与档案"].firstMatch
        XCTAssertTrue(persona.waitForExistence(timeout:5));persona.tap()
        XCTAssertTrue(companion.buttons["保存"].firstMatch.waitForExistence(timeout:10),app.debugDescription)
        screenshot("l188-native-tools-persona")
        companion.buttons["关闭聊天工具"].firstMatch.tap()
        companion.buttons["‹ 返回日常"].firstMatch.tap()
        XCTAssertTrue(daily.buttons["陪伴功能"].firstMatch.waitForExistence(timeout:30),app.debugDescription);app.terminate()
    }
    override func setUpWithError() throws { continueAfterFailure = false }

    func testLoadKeyboardKeepsCharacterOnScreen() throws { try checkCharacter("load", name: "Load") }
    func testZuoKeyboardKeepsCharacterOnScreen() throws { try checkCharacter("zuo", name: "左见") }
    func testLinKeyboardKeepsCharacterOnScreen() throws { try checkCharacter("lin", name: "林创") }

    func testCompanionEntryAndReturnPreserveOriginalApp() throws {
        let app=XCUIApplication();app.terminate();app.launchArguments=["--ui-test-character","load"];app.launch()
        let daily=app.webViews["emptybox.daily.web"]
        let back=daily.buttons["返回"].firstMatch
        XCTAssertTrue(back.waitForExistence(timeout:25));back.tap()
        let entry=daily.buttons["陪伴功能"].firstMatch
        XCTAssertTrue(entry.waitForExistence(timeout:30),app.debugDescription);entry.tap()
        let companion=app.webViews["emptybox.companion.web"]
        XCTAssertTrue(companion.waitForExistence(timeout:40),app.debugDescription)
        let close=companion.buttons["‹ 返回日常"].firstMatch
        XCTAssertTrue(close.waitForExistence(timeout:40),app.debugDescription);screenshot("companion-real-entry")
        close.tap()
        XCTAssertTrue(daily.buttons["陪伴功能"].firstMatch.waitForExistence(timeout:30),app.debugDescription);screenshot("companion-returned-original-home")
        app.terminate()
    }

    private func screenshot(_ name: String) {
        let attachment = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        attachment.name = name; attachment.lifetime = .keepAlways; add(attachment)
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

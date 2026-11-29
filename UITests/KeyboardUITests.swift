import XCTest

final class KeyboardUITests: XCTestCase {
    func testIncrementalToolsOpenAndReturnWithoutReplacingOriginal() throws {
        let app=XCUIApplication();app.terminate();app.launchArguments=["--ui-test-character","load"];app.launch()
        let back=app.webViews.buttons["返回"].firstMatch
        XCTAssertTrue(back.waitForExistence(timeout:25));back.tap()
        let entry=app.webViews.buttons["陪伴功能"].firstMatch
        XCTAssertTrue(entry.waitForExistence(timeout:10));entry.tap()
        let tools=app.webViews.buttons["聊天工具"].firstMatch
        XCTAssertTrue(tools.waitForExistence(timeout:25))
        for _ in 0..<3{if tools.isHittable{break};app.swipeUp()}
        tools.tap()
        let persona=app.webViews.buttons["人格与档案"].firstMatch
        XCTAssertTrue(persona.waitForExistence(timeout:5));persona.tap()
        XCTAssertTrue(app.webViews.buttons["保存"].firstMatch.waitForExistence(timeout:5))
        screenshot("l188-native-tools-persona")
        app.webViews.buttons["关闭聊天工具"].firstMatch.tap()
        app.webViews.buttons["‹ 返回日常"].firstMatch.tap()
        XCTAssertTrue(entry.waitForExistence(timeout:10));app.terminate()
    }
    override func setUpWithError() throws { continueAfterFailure = false }

    func testLoadKeyboardKeepsCharacterOnScreen() throws { try checkCharacter("load", name: "Load") }
    func testZuoKeyboardKeepsCharacterOnScreen() throws { try checkCharacter("zuo", name: "左见") }
    func testLinKeyboardKeepsCharacterOnScreen() throws { try checkCharacter("lin", name: "林创") }

    func testCompanionEntryAndReturnPreserveOriginalApp() throws {
        let app=XCUIApplication();app.terminate();app.launchArguments=["--ui-test-character","load"];app.launch()
        let back=app.webViews.buttons["返回"].firstMatch
        XCTAssertTrue(back.waitForExistence(timeout:25));back.tap()
        let entry=app.webViews.buttons["陪伴功能"].firstMatch
        XCTAssertTrue(entry.waitForExistence(timeout:10));entry.tap()
        let close=app.webViews.buttons["‹ 返回日常"].firstMatch
        XCTAssertTrue(close.waitForExistence(timeout:25));screenshot("companion-real-entry")
        close.tap()
        XCTAssertTrue(entry.waitForExistence(timeout:10));screenshot("companion-returned-original-home")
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

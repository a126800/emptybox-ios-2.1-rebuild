import XCTest

final class ThreePersonUITests: XCTestCase {
    override func setUpWithError() throws {continueAfterFailure=false}
    func testLandscapeStageKeyboardAndReturnToPortrait() throws { try checkScene(portraitMode:false) }
    func testPortraitStageKeyboardAndReturnToPortrait() throws { try checkScene(portraitMode:true) }
    func testRepeatedLandscapeAndPortraitEntryAlwaysFillsScreen() throws {
        let app=XCUIApplication();app.launchArguments=["--ui-test-character","load"];app.launch();defer{app.terminate()}
        let web=app.webViews["daily.web"],back=web.buttons["返回"].firstMatch
        XCTAssertTrue(back.waitForExistence(timeout:30));back.tap()
        for portraitMode in [false,true,false,true] {
            let entry=web.buttons[portraitMode ? "三人修罗场 竖屏" : "三人修罗场 横屏"].firstMatch
            for _ in 0..<6 {if entry.exists && entry.isHittable {break};web.swipeUp()}
            XCTAssertTrue(entry.waitForExistence(timeout:10));entry.tap()
            let input=web.textViews["对场景中的角色说话"].firstMatch
            XCTAssertTrue(input.waitForExistence(timeout:12))
            let settled=XCTNSPredicateExpectation(predicate:NSPredicate { _,_ in portraitMode ? app.frame.height>app.frame.width : app.frame.width>app.frame.height },object:app)
            XCTAssertEqual(XCTWaiter.wait(for:[settled],timeout:10),.completed)
            for name in ["Load","左见","林创"] {
                let actor=web.images[name+"立绘"].firstMatch
                XCTAssertTrue(actor.exists)
                XCTAssertLessThan(abs(actor.frame.maxY-app.frame.maxY),3,"Reentry must not retain previous landscape height")
            }
            XCTAssertFalse(web.buttons["三人修罗场 横屏"].firstMatch.exists,"Underlying home must not remain visible behind a half-height scene")
            let image=XCTAttachment(screenshot:XCUIScreen.main.screenshot());image.name=portraitMode ? "reentry-portrait-full-height" : "reentry-landscape-full-height";image.lifetime = .keepAlways;add(image)
            web.buttons[portraitMode ? "退出修罗场" : "结束修罗场"].firstMatch.tap()
            let restored=XCTNSPredicateExpectation(predicate:NSPredicate { _,_ in app.frame.height>app.frame.width },object:app)
            XCTAssertEqual(XCTWaiter.wait(for:[restored],timeout:10),.completed)
        }
    }
    func testSceneSettingsSubmenusRemainUsableInBothOrientations() throws {
        let app=XCUIApplication();app.launchArguments=["--ui-test-character","load"];app.launch();defer{app.terminate()}
        let web=app.webViews["daily.web"],back=web.buttons["返回"].firstMatch
        XCTAssertTrue(back.waitForExistence(timeout:30));back.tap()
        for portraitMode in [true,false] {
            let entry=web.buttons[portraitMode ? "三人修罗场 竖屏" : "三人修罗场 横屏"].firstMatch
            for _ in 0..<6 {if entry.exists && entry.isHittable {break};web.swipeUp()}
            XCTAssertTrue(entry.waitForExistence(timeout:10));entry.tap()
            XCTAssertTrue(web.textViews["对场景中的角色说话"].firstMatch.waitForExistence(timeout:15))
            for (name,control) in [("表情与服装","Load表情"),("分句阅读","分句阅读方式"),("独立公共记忆","修罗场公共记忆")] {
                web.buttons["场景菜单"].firstMatch.tap()
                let choice=web.buttons[name].firstMatch;XCTAssertTrue(choice.waitForExistence(timeout:6));choice.tap()
                let field=web.descendants(matching:.any).matching(NSPredicate(format:"label == %@",control)).firstMatch
                XCTAssertTrue(field.waitForExistence(timeout:6),"Submenu must contain actual controls rather than an InvalidStateError")
                XCTAssertFalse(web.staticTexts["The object is in an invalid state."].firstMatch.exists)
                if name == "分句阅读" {
                    let save=web.buttons["保存阅读设置"].firstMatch
                    if !save.isHittable {web.swipeUp()};XCTAssertTrue(save.isHittable);save.tap()
                }
                let shot=XCTAttachment(screenshot:XCUIScreen.main.screenshot());shot.name=(portraitMode ? "portrait-" : "landscape-")+name;shot.lifetime = .keepAlways;add(shot)
                let closePanel=web.buttons["关闭面板"].firstMatch
                XCTAssertTrue(closePanel.waitForExistence(timeout:6));closePanel.tap()
            }
            web.buttons[portraitMode ? "退出修罗场" : "结束修罗场"].firstMatch.tap()
            let restored=XCTNSPredicateExpectation(predicate:NSPredicate { _,_ in app.frame.height>app.frame.width },object:app)
            XCTAssertEqual(XCTWaiter.wait(for:[restored],timeout:10),.completed)
        }
    }
    func testLudoEntryRulesBoardAndSavedProgress() throws {
        let app=XCUIApplication();app.launchArguments=["--ui-test-character","load"];app.launch();defer{app.terminate()}
        let web=app.webViews["daily.web"],back=web.buttons["返回"].firstMatch
        XCTAssertTrue(back.waitForExistence(timeout:30));back.tap()
        let entry=web.buttons.matching(NSPredicate(format:"label CONTAINS %@","飞行棋")).firstMatch
        for _ in 0..<6 {if entry.exists && entry.isHittable {break};web.swipeUp()}
        XCTAssertTrue(entry.waitForExistence(timeout:10));entry.tap()
        let roll=web.buttons["掷骰子"].firstMatch;XCTAssertTrue(roll.waitForExistence(timeout:10))
        web.buttons["规则"].firstMatch.tap();XCTAssertTrue(web.staticTexts.matching(NSPredicate(format:"label CONTAINS %@","终点跑道")).firstMatch.waitForExistence(timeout:5));web.buttons["返回棋局"].tap()
        let first=web.buttons["掷骰子"].firstMatch;XCTAssertTrue(first.isEnabled);first.tap()
        let ready=XCTNSPredicateExpectation(predicate:NSPredicate(format:"isEnabled == false"),object:web.buttons["掷骰子"].firstMatch)
        XCTAssertEqual(XCTWaiter.wait(for:[ready],timeout:5),.completed,"After rolling, choose a legal highlighted token or the turn auto-advances")
        let shot=XCTAttachment(screenshot:XCUIScreen.main.screenshot());shot.name="ludo-board-initial-turn";shot.lifetime = .keepAlways;add(shot)
        let exit=web.buttons["返回"].firstMatch;exit.tap()
        entry.tap();XCTAssertTrue(web.buttons["新局"].waitForExistence(timeout:6));XCTAssertTrue(web.buttons["掷骰子"].waitForExistence(timeout:6))
    }
    func testLudoEntryRulesBoardAndSavedProgress() throws {
        let app=XCUIApplication();app.launchArguments=["--ui-test-character","load"];app.launch();defer{app.terminate()}
        let web=app.webViews["daily.web"],back=web.buttons["返回"].firstMatch
        XCTAssertTrue(back.waitForExistence(timeout:30));back.tap()
        let entry=web.buttons.matching(NSPredicate(format:"label CONTAINS %@","飞行棋")).firstMatch
        for _ in 0..<6 {if entry.exists && entry.isHittable {break};web.swipeUp()}
        XCTAssertTrue(entry.waitForExistence(timeout:10));entry.tap()
        let roll=web.buttons["掷骰子"].firstMatch;XCTAssertTrue(roll.waitForExistence(timeout:10))
        web.buttons["规则"].firstMatch.tap();XCTAssertTrue(web.staticTexts.matching(NSPredicate(format:"label CONTAINS %@","终点跑道")).firstMatch.waitForExistence(timeout:5));web.buttons["返回棋局"].tap()
        let firstRoll=web.buttons["掷骰子"].firstMatch;XCTAssertTrue(firstRoll.isEnabled);firstRoll.tap()
        let gameLog=web.descendants(matching:.any).matching(NSPredicate(format:"identifier == %@", "ludo-log")).firstMatch
        XCTAssertTrue(gameLog.waitForExistence(timeout:5));XCTAssertTrue(gameLog.waitForExistence(timeout:5))
        let rolled=XCTNSPredicateExpectation(predicate:NSPredicate(format:"label CONTAINS %@", "你掷出"),object:gameLog)
        XCTAssertEqual(XCTWaiter.wait(for:[rolled],timeout:5),.completed)
        let shot=XCTAttachment(screenshot:XCUIScreen.main.screenshot());shot.name="ludo-board-after-first-roll";shot.lifetime = .keepAlways;add(shot)
        web.buttons["返回"].firstMatch.tap();web.buttons["确认"].tap()
        entry.tap();XCTAssertTrue(web.buttons["新局"].waitForExistence(timeout:8));XCTAssertTrue(web.staticTexts.matching(NSPredicate(format:"label CONTAINS %@","掷出")).firstMatch.exists)
    }
    private func checkScene(portraitMode:Bool) throws {
        let app=XCUIApplication();app.launchArguments=["--ui-test-character","load"];app.launch()
        defer{app.terminate()}
        let web=app.webViews["daily.web"]
        let back=web.buttons["返回"].firstMatch
        XCTAssertTrue(back.waitForExistence(timeout:30));back.tap()
        let entry=web.buttons[portraitMode ? "三人修罗场 竖屏" : "三人修罗场 横屏"].firstMatch
        for _ in 0..<6 {if entry.exists&&entry.isHittable{break};web.swipeUp()}
        XCTAssertTrue(entry.waitForExistence(timeout:10));entry.tap()
        let input=web.textViews["对场景中的角色说话"].firstMatch
        XCTAssertTrue(input.waitForExistence(timeout:15))
        let landscape=XCTNSPredicateExpectation(predicate:NSPredicate { _,_ in portraitMode ? app.frame.height > app.frame.width : app.frame.width > app.frame.height },object:app)
        XCTAssertEqual(XCTWaiter.wait(for:[landscape],timeout:12),.completed)
        for name in ["Load","左见","林创"] {
            let present=web.images[name+"立绘"].firstMatch
            XCTAssertTrue(present.waitForExistence(timeout:5),"All three actors must remain in the scene")
            XCTAssertLessThan(abs(present.frame.maxY-app.frame.maxY),3,"Actor artwork must meet the physical bottom: \(name)")
        }
        let actor=web.images["Load立绘"].firstMatch
        XCTAssertTrue(actor.exists)
        let original=actor.frame
        XCTAssertGreaterThanOrEqual(original.minY,0)
        if !portraitMode { XCTAssertLessThanOrEqual(original.maxX,input.frame.minX+5) }
        let before=XCTAttachment(screenshot:XCUIScreen.main.screenshot());before.name=portraitMode ? "three-person-native-portrait" : "three-person-native-landscape";before.lifetime = .keepAlways;add(before)
        input.tap();XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout:10));input.typeText("keyboard\nmultiline")
        let current=actor.frame
        XCTAssertLessThan(abs(current.minY-original.minY),3)
        XCTAssertLessThan(abs(current.height-original.height),3)
        let keyboardShot=XCTAttachment(screenshot:XCUIScreen.main.screenshot());keyboardShot.name=portraitMode ? "three-person-native-portrait-keyboard" : "three-person-native-landscape-keyboard";keyboardShot.lifetime = .keepAlways;add(keyboardShot)
        print("SCENE_NATIVE_GAP input=\(input.frame) keyboard=\(app.keyboards.firstMatch.frame) app=\(app.frame)")
        XCTAssertLessThanOrEqual(input.frame.maxY,app.keyboards.firstMatch.frame.minY+3)
        XCTAssertLessThan(app.keyboards.firstMatch.frame.minY-input.frame.maxY,16,"Composer must dock closely above the keyboard")
        for name in ["Load","左见","林创"] {
            XCTAssertLessThan(abs(web.images[name+"立绘"].firstMatch.frame.maxY-app.frame.maxY),3,"Keyboard must not lift actor artwork")
        }
        let done=web.buttons["收起键盘"].firstMatch
        XCTAssertTrue(done.waitForExistence(timeout:5));done.tap()
        let dismissed=XCTNSPredicateExpectation(predicate:NSPredicate(format:"exists == false"),object:app.keyboards.firstMatch)
        XCTAssertEqual(XCTWaiter.wait(for:[dismissed],timeout:8),.completed)
        XCTAssertTrue(input.exists,"Hiding the keyboard must not dismiss the scene")
        XCTAssertTrue(portraitMode ? app.frame.height>app.frame.width : app.frame.width>app.frame.height,"Hiding the keyboard must not change orientation")
        let close=web.buttons.matching(NSPredicate(format:"identifier == %@ OR label == %@ OR label == %@","tp-close","结束修罗场","退出修罗场")).firstMatch
        XCTAssertTrue(close.waitForExistence(timeout:8),app.debugDescription);close.tap()
        let portrait=XCTNSPredicateExpectation(predicate:NSPredicate { _,_ in app.frame.height > app.frame.width },object:app)
        XCTAssertEqual(XCTWaiter.wait(for:[portrait],timeout:12),.completed)
    }
}

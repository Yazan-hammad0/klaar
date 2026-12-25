import XCTest

/// Uses the app from the outside, as a person does, and keeps a picture of the main screens in light and dark.
final class ScreenTests: XCTestCase {
    static let seed = """
    (function(){if(sessionStorage.getItem('seeded'))return;sessionStorage.setItem('seeded','1');var d=new Date(),k=function(x){return x.getFullYear()+'-'+('0'+(x.getMonth()+1)).slice(-2)+'-'+('0'+x.getDate()).slice(-2)},p={},r={};
    LESSON_ORDER.drive.forEach(function(t){p[t]=-1});r[k(d)]=12;var e=new Date(d.getTime()+12*864e5);
    KLAAR.replace({v:1,onboarded:true,track:'drive',goal:30,prof:{v:2,at:Date.now(),exam:{drive:{when:'date',date:k(e)}}},t:{drive:{primers:p,right:r,days:r,ans:20,ok:12}}});
    var s=document.getElementById('setup');if(s)s.remove();document.body.style.overflow='';
    document.querySelector('.tab[data-view="home"]').click()})()
    """

    private let app = XCUIApplication()

    override func setUp() { continueAfterFailure = true }

    private func picture(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = "screen-\(name)"
        a.lifetime = .keepAlways
        add(a)
    }

    private func launch(seeded: Bool = true, _ arguments: [String] = []) {
        app.launchEnvironment = seeded ? ["KLAAR_SEED": Self.seed] : [:]
        app.launchArguments = arguments
        app.launch()
        XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 30))
        Thread.sleep(forTimeInterval: 4)
    }

    /// The tab bar is a real one: found as tabs or buttons by the system, on iPhone at the bottom, on iPad at the top.
    private func tab(_ name: String) {
        let b = app.tabBars.buttons[name].exists ? app.tabBars.buttons[name] : app.buttons.matching(NSPredicate(format: "label == %@", name)).firstMatch
        XCTAssertTrue(b.waitForExistence(timeout: 10), "no tab \(name)")
        b.tap()
        Thread.sleep(forTimeInterval: 1.2)
    }

    private func text(_ s: String) -> XCUIElement { app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", s)).firstMatch }

    func testA_FirstStart() {
        launch(seeded: false)
        picture("1-first-start")
    }

    /// store/ci/ios.sh runs the tests in light mode, then sets the simulator to dark and runs B and C again.
    private let mode = ProcessInfo.processInfo.environment["KLAAR_MODE"] ?? "light"

    /// The app really is light or dark: the page's ground, at the left edge half way down.
    private func checkMode(line: UInt = #line) {
        guard let image = XCUIScreen.main.screenshot().image.cgImage else { return XCTFail("no picture", line: line) }
        let c = CGContext(data: nil, width: 1, height: 1, bitsPerComponent: 8, bytesPerRow: 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
        let w = CGFloat(image.width), h = CGFloat(image.height)
        c.draw(image, in: CGRect(x: -4, y: -h / 2, width: w, height: h))
        let bytes = c.data!.bindMemory(to: UInt8.self, capacity: 4), pixel = [bytes[0], bytes[1], bytes[2]]
        let bright = (Int(pixel[0]) + Int(pixel[1]) + Int(pixel[2])) / 3
        XCTAssertTrue(mode == "dark" ? bright < 60 : bright > 200, "the phone is in \(mode) mode, but the app's ground is \(pixel)", line: line)
    }

    func testB_Screens() {
        launch()
        checkMode()
        picture("2-today-\(mode)")
        tab("Learn"); picture("3-learn-\(mode)")
        XCTAssertTrue(text("Priority").exists)
        tab("Practice"); picture("4-practice-\(mode)")
        app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS 'A mix of what'")).firstMatch.tap()
        Thread.sleep(forTimeInterval: 1.5); picture("5-question-\(mode)")
        tab("Exams"); picture("6-exams-\(mode)")
    }

    func testC_MockExamAndItsTimer() {
        launch()
        tab("Exams")
        app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS 'Full'")).firstMatch.tap()
        Thread.sleep(forTimeInterval: 2)
        checkMode()
        picture("7-mock-\(mode)")
        // leave the app: the timer goes on in the Dynamic Island, and in the notification list that is also the lock screen
        XCUIDevice.shared.press(.home)
        Thread.sleep(forTimeInterval: 12)   // a slow simulator needs several seconds to open the island
        picture("8-timer-outside-the-app-\(mode)")
        let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        home.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: 0)).press(forDuration: 0.1, thenDragTo: home.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: 0.8)))
        Thread.sleep(forTimeInterval: 3)
        picture("9-timer-on-the-lock-screen-\(mode)")
        // the phone closes the app during the exam: opening it again goes on with the exam
        app.terminate()
        launch(seeded: false)
        XCTAssertTrue(text("/ 50").waitForExistence(timeout: 10), "the exam did not go on after the app was closed")
        picture("16-exam-goes-on-\(mode)")
    }

    func testD_LargeText() {
        launch(["-UIPreferredContentSizeCategoryName", "UICTContentSizeCategoryAccessibilityL"])
        picture("10-large-text-today")
        tab("Practice"); picture("11-large-text-practice")
    }

    func testE_EdgeSwipeGoesBack() {
        launch()
        // it can be on or off (aria-pressed), so the phone does not list it as a plain button
        let profile = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == 'Profile'")).firstMatch
        guard profile.waitForExistence(timeout: 10) else { return XCTFail("no Profile button. " + app.webViews.firstMatch.debugDescription.prefix(3000)) }
        print("AUDIT Profile is a \(profile.elementType.rawValue), \(profile.debugDescription.prefix(200))")
        profile.tap()
        XCTAssertTrue(text("Daily goal").waitForExistence(timeout: 5))
        picture("12-profile")
        let w = app.windows.firstMatch
        w.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0.5)).press(forDuration: 0.05, thenDragTo: w.coordinate(withNormalizedOffset: CGVector(dx: 0.7, dy: 0.5)))
        Thread.sleep(forTimeInterval: 1.5)
        XCTAssertFalse(text("How you learn").exists, "still on the profile")
        picture("13-after-swipe")
    }

    func testF_Accessibility() throws {
        launch()
        // our colours are checked in tests/a11y.py; the page's text size follows the phone through native.js, which this audit cannot see
        for name in ["Today", "Learn", "Exams"] {
            tab(name)
            try app.performAccessibilityAudit(for: [.sufficientElementDescription, .hitRegion, .trait]) { issue in
                print("AUDIT \(name): \(issue.compactDescription) \(issue.element?.debugDescription.prefix(160) ?? "")")
                return issue.auditType == .hitRegion   // links inside a sentence are allowed to be small; the list is in the log
            }
        }
    }

    func testG_Orientation() {
        guard UIDevice.current.userInterfaceIdiom == .pad else { return }
        XCUIDevice.shared.orientation = .landscapeLeft
        launch()
        picture("14-ipad-on-its-side")
        tab("Learn"); picture("15-ipad-on-its-side-learn")
        XCUIDevice.shared.orientation = .portrait
    }
}

import ActivityKit
import SwiftUI
import UserNotifications
import XCTest
@testable import App

/// Runs inside the real app on a simulator: the page, the tab bar, the widgets' data, the exam timer and the shortcuts together.
@MainActor
final class AppTests: XCTestCase {
    static let seed = """
    (function(){var d=new Date(),k=function(x){return x.getFullYear()+'-'+('0'+(x.getMonth()+1)).slice(-2)+'-'+('0'+x.getDate()).slice(-2)},p={},r={};
    LESSON_ORDER.drive.forEach(function(t){p[t]=-1});r[k(d)]=12;var e=new Date(d.getTime()+12*864e5);
    KLAAR.replace({v:1,onboarded:true,track:'drive',goal:30,prof:{v:2,at:Date.now(),exam:{drive:{when:'date',date:k(e)}}},t:{drive:{primers:p,right:r,days:r,ans:20,ok:12}}});
    var s=document.getElementById('setup');if(s)s.remove();document.body.style.overflow='';return true})()
    """

    private var tabs: TabsController!

    override func setUp() async throws {
        for _ in 0..<100 where TabsController.current == nil { try await Task.sleep(for: .milliseconds(100)) }
        tabs = try XCTUnwrap(TabsController.current)
        try await until("!!(window.KLAAR && window.KLAAR_NATIVE && document.readyState==='complete')")
        _ = try await js(Self.seed)
        _ = try await js("KLAAR.closeSheet(); KLAAR.start('home')")
    }

    private func js(_ code: String) async throws -> Any? {
        try await withCheckedThrowingContinuation { c in
            tabs.web.webView!.evaluateJavaScript(code) { v, e in
                if let e, (e as NSError).code != 5 { c.resume(throwing: e) } else { c.resume(returning: v) }   // 5: a result that cannot be passed on, such as undefined
            }
        }
    }

    private func until(_ code: String, _ seconds: Double = 20, line: UInt = #line) async throws {
        let end = Date.now.addingTimeInterval(seconds)
        while Date.now < end {
            if try await js(code) as? Bool == true { return }
            try await Task.sleep(for: .milliseconds(100))
        }
        XCTFail("still not true after \(seconds) seconds: \(code)", line: line)
    }

    private func wait(_ what: String, _ seconds: Double = 15, line: UInt = #line, _ ok: () async -> Bool) async throws {
        let end = Date.now.addingTimeInterval(seconds)
        while Date.now < end {
            if await ok() { return }
            try await Task.sleep(for: .milliseconds(100))
        }
        XCTFail(what, line: line)
    }

    func testThePageComesFromTheAppItself() async throws {
        let origin = try await js("location.origin") as? String
        XCTAssertEqual(origin, "capacitor://localhost")
        let clean = try await js("!document.querySelector('.install, #upd') && Capacitor.getPlatform() === 'ios' && document.documentElement.classList.contains('shell')") as? Bool
        XCTAssertEqual(clean, true)
        let bar = try await js("getComputedStyle(document.querySelector('.tabbar')).display") as? String
        XCTAssertEqual(bar, "none", "two tab bars")
        let family = try await js("document.fonts.check('16px \"Familjen Grotesk\"')") as? Bool
        XCTAssertEqual(family, true)
    }

    func testTabBarAndPageAgree() async throws {
        // a tap on the bar
        let learn = try XCTUnwrap(tabs.viewControllers?[1])
        tabs.selectedIndex = 1
        tabs.tabBarController(tabs, didSelect: learn)
        try await until("document.body.getAttribute('data-view') === 'learn'")
        XCTAssertTrue(tabs.web.parent === learn, "the page did not move to the chosen tab")
        // the page goes somewhere by itself
        _ = try await js("KLAAR.start('exams')")
        try await wait("the bar does not follow the page") { self.tabs.selectedIndex == 3 }
        XCTAssertTrue(tabs.web.parent === tabs.viewControllers?[3])
        // the page keeps its lines clear of the bar
        let bottom = try await js("parseFloat(getComputedStyle(document.querySelector('main')).paddingBottom)") as? Double ?? 0
        if UIDevice.current.userInterfaceIdiom == .phone { XCTAssertGreaterThan(bottom, 24 + 34 + 20, "the last lines are under the tab bar") }
    }

    func testBackGesture() async throws {
        _ = try await js("KLAAR.start('learn'); document.getElementById('prof-btn').click()")
        let went = expectation(description: "slid back")
        tabs.goBack { ok in XCTAssertTrue(ok); went.fulfill() }
        await fulfillment(of: [went], timeout: 10)
        try await until("document.body.getAttribute('data-view') === 'learn'")
        _ = try await js("KLAAR.start('home')")
        let stayed = expectation(description: "nothing to go back to")
        tabs.goBack { ok in XCTAssertFalse(ok); stayed.fulfill() }
        await fulfillment(of: [stayed], timeout: 10)
    }

    func testBackWorksWithoutAPictureOfTheOldScreen() async throws {
        let usual = tabs.picture
        defer { tabs.picture = usual }
        tabs.picture = { _ in nil }
        _ = try await js("KLAAR.start('learn'); document.getElementById('prof-btn').click()")
        let went = expectation(description: "went back")
        tabs.goBack { ok in XCTAssertTrue(ok); went.fulfill() }
        await fulfillment(of: [went], timeout: 10)
        try await until("document.body.getAttribute('data-view') === 'learn'")
    }

    func testWidgetsGetTheProgress() async throws {
        Learned.clear()
        _ = try await js("KLAAR.finish('drive', 50)")
        try await wait("nothing reached the App Group") { Learned.load() != nil }
        let p = try XCTUnwrap(Learned.load())
        XCTAssertEqual(p.goal, 50)
        XCTAssertEqual(p.right(on: .now), 12)
        XCTAssertEqual(p.right(on: .now.addingTimeInterval(86400)), 0, "yesterday's answers count today")
        XCTAssertEqual(p.daysToExam(from: .now), 12)
        XCTAssertFalse(p.next.isEmpty)
    }

    func testCountingDays() {
        let day = Learned.format.date(from: "2027-03-27")!
        XCTAssertEqual(Learned(exam: "2027-03-29").daysToExam(from: day.addingTimeInterval(23 * 3600)), 2, "wrong over the change to summer time")
        XCTAssertEqual(Learned(exam: "2027-03-27").daysToExam(from: day.addingTimeInterval(3600)), 0)
        XCTAssertNil(Learned(exam: "2027-03-26").daysToExam(from: day))
        XCTAssertNil(Learned().daysToExam(from: day))
    }

    func testShortcutsAndTheExamTimer() async throws {
        _ = try await StartQuestions().perform()
        try await until("document.body.getAttribute('data-view') === 'feed' && !!document.querySelector('#v-feed #qcard')")
        _ = try await StartMockExam().perform()
        try await until("!!document.getElementById('x-timer')")
        XCTAssertEqual(KlaarShortcuts.appShortcuts.count, 2)
        XCTAssertTrue(ActivityAuthorizationInfo().areActivitiesEnabled || UIDevice.current.userInterfaceIdiom == .pad)
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        try await wait("no exam timer started") { Activity<MockAttributes>.activities.count == 1 }
        let a = try XCTUnwrap(Activity<MockAttributes>.activities.first)
        XCTAssertEqual(a.attributes.total, 50)
        XCTAssertEqual(a.content.state.end.timeIntervalSinceNow, 1800, accuracy: 60)
        _ = try await js("document.querySelector('#v-exams [data-act=fwd]').click()")
        try await wait("the timer is not told about question 2") { a.content.state.at == 2 }
        _ = try await js("document.querySelector('#v-exams [data-act=quit]').click()")
        try await wait("the timer goes on after the exam") { Activity<MockAttributes>.activities.isEmpty }
    }

    func testNoPermissionIsAskedAtStart() async throws {
        let s = await UNUserNotificationCenter.current().notificationSettings()
        XCTAssertEqual(s.authorizationStatus, .notDetermined)
    }

    /// Draws every widget and the lock screen timer. The pictures are kept with the test results and looked at by a person.
    func testWidgetPictures() throws {
        XCTAssertNotNil(UIFont(name: "KlaarDisplay", size: 12), "the widgets' heading font is missing")
        XCTAssertNotNil(UIFont(name: "KlaarText", size: 12), "the widgets' reading font is missing")
        let now = Date.now, key = Learned.format.string(from: now)
        func content(_ right: Int, _ days: Int?) -> WidgetContent {
            let exam = days.map { Learned.format.string(from: Calendar.current.date(byAdding: .day, value: $0, to: now)!) } ?? ""
            return WidgetContent(progress: Learned(day: key, right: right, goal: 30, exam: exam, next: "Learn Priority: roundabouts and lights"), date: now)
        }
        let cases: [(String, WidgetContent)] = [("exam-in-12", content(18, 12)), ("no-exam", content(18, nil)), ("goal-done", content(31, 1)), ("exam-today", content(0, 0)), ("empty", WidgetContent(progress: nil, date: now))]
        for (name, c) in cases {
            picture("widget-small-\(name)", SmallWidget(content: c).padding(16).frame(width: 170, height: 170).background(Color.ink, in: RoundedRectangle(cornerRadius: 24)))
            picture("widget-medium-\(name)", MediumWidget(content: c).padding(16).frame(width: 364, height: 170).background(Color.ink, in: RoundedRectangle(cornerRadius: 24)))
        }
        let state = MockAttributes.ContentState(at: 12, answered: 11, end: now.addingTimeInterval(1312))
        picture("timer", MockTimer(title: "Full mock exam", total: 50, state: state, over: false).frame(width: 370).background(Color.ink, in: RoundedRectangle(cornerRadius: 24)))
        picture("timer-over", MockTimer(title: "Full mock exam", total: 50, state: state, over: true).frame(width: 370).background(Color.ink, in: RoundedRectangle(cornerRadius: 24)))
    }

    private func picture(_ name: String, _ view: some View) {
        let r = ImageRenderer(content: view.padding(12).background(Color.gray))
        r.scale = 3
        guard let image = r.uiImage else { return XCTFail("could not draw \(name)") }
        let a = XCTAttachment(image: image)
        a.name = name
        a.lifetime = .keepAlways
        add(a)
    }
}

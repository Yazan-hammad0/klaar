import ActivityKit
import Capacitor
import UIKit
import WidgetKit

/// The iPhone side of store/web/native.js: widgets, the exam timer, the tab bar, text size and settings.
@objc(KlaarNative)
final class KlaarNative: CAPPlugin, CAPBridgedPlugin {
    let identifier = "KlaarNative"
    let jsName = "KlaarNative"
    let pluginMethods: [CAPPluginMethod] = ["widget", "clear", "mockStart", "mockUpdate", "mockEnd", "tabs", "textScale", "openSettings"]
        .map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }

    override func load() {
        DispatchQueue.main.async {
            Route.shared.send = { [weak self] place in self?.notifyListeners("route", data: ["place": place], retainUntilConsumed: true) }
        }
        NotificationCenter.default.addObserver(forName: UIContentSizeCategory.didChangeNotification, object: nil, queue: .main) { [weak self] _ in
            self?.notifyListeners("textScale", data: ["scale": Self.scale])
        }
    }

    // MARK: widgets

    @objc func widget(_ call: CAPPluginCall) {
        let p = Progress(day: call.getString("day") ?? "", right: call.getInt("right") ?? 0, goal: call.getInt("goal") ?? 30,
                         exam: call.getString("exam") ?? "", next: String((call.getString("next") ?? "").prefix(80)))
        if p != Progress.load() {
            p.save()
            WidgetCenter.shared.reloadAllTimelines()
        }
        call.resolve()
    }

    /// "Delete everything on this phone" also empties the widgets.
    @objc func clear(_ call: CAPPluginCall) {
        Progress.clear()
        WidgetCenter.shared.reloadAllTimelines()
        endAll { call.resolve() }
    }

    // MARK: the exam timer (a Live Activity). It lives on this phone only: no push, no server.

    private func state(_ call: CAPPluginCall) -> ActivityContent<MockAttributes.ContentState> {
        let end = Date(timeIntervalSince1970: (call.getDouble("end") ?? 0) / 1000)
        return ActivityContent(state: .init(at: call.getInt("at") ?? 1, answered: call.getInt("answered") ?? 0, end: end), staleDate: end)
    }

    @objc func mockStart(_ call: CAPPluginCall) {
        let content = state(call), about = MockAttributes(title: call.getString("title") ?? "Mock exam", total: call.getInt("total") ?? 50)
        guard ActivityAuthorizationInfo().areActivitiesEnabled, content.state.end > .now else { call.resolve(["shown": false]); return }
        endAll {
            do {
                _ = try Activity.request(attributes: about, content: content)
                call.resolve(["shown": true])
            } catch {
                call.resolve(["shown": false, "why": "\(error)"])   // the exam goes on without it
            }
        }
    }

    @objc func mockUpdate(_ call: CAPPluginCall) {
        let content = state(call)
        Task {
            for a in Activity<MockAttributes>.activities { await a.update(content) }
            call.resolve()
        }
    }

    @objc func mockEnd(_ call: CAPPluginCall) { endAll { call.resolve() } }

    private func endAll(_ then: @escaping @MainActor () -> Void) {
        Task { @MainActor in
            for a in Activity<MockAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) }
            then()
        }
    }

    // MARK: tab bar, text size, settings

    @objc func tabs(_ call: CAPPluginCall) {
        let id = call.getString("selected") ?? "", hidden = call.getBool("hidden") ?? false
        DispatchQueue.main.async {
            TabsController.current?.select(id, hidden: hidden)
            call.resolve()
        }
    }

    /// How much larger than normal the person wants to read, from Settings (Dynamic Type).
    private static var scale: Double { Double(UIFontMetrics(forTextStyle: .body).scaledValue(for: 100)) / 100 }

    @objc func textScale(_ call: CAPPluginCall) {
        DispatchQueue.main.async { call.resolve(["scale": Self.scale]) }
    }

    @objc func openSettings(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let u = URL(string: UIApplication.openNotificationSettingsURLString) { UIApplication.shared.open(u) }
            call.resolve()
        }
    }
}

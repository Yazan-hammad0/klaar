import Capacitor
import UIKit

/// The native tab bar, with one page behind it.
///
/// The page is a single web view that keeps its state, so there is one of it and four empty tabs. The web view moves to
/// the tab that is chosen. That gives the phone's own tab bar with everything that comes with it: the look of the iOS version it runs
/// on, the bar at the top on an iPad, large text, VoiceOver ("Learn, tab, 2 of 4") and safe areas. The page's own bar is
/// hidden (store/web/native.css). Which screen shows is always decided by the page: a tap is passed on, and the page answers with `select`.
final class TabsController: UITabBarController, UITabBarControllerDelegate, UIGestureRecognizerDelegate {
    static let ids = ["home", "learn", "feed", "exams"]
    private(set) static weak var current: TabsController?

    let web = PageController()
    private var asleep = false

    override func viewDidLoad() {
        super.viewDidLoad()
        Self.current = self
        delegate = self
        view.backgroundColor = UIColor(named: "Ground")
        let looks = [("Today", "sun.max"), ("Learn", "book"), ("Practice", "checkmark.rectangle.portrait"), ("Exams", "timer")]
        viewControllers = looks.enumerated().map { i, look in
            let vc = UIViewController()
            vc.view.backgroundColor = UIColor(named: "Ground")
            vc.tabBarItem = UITabBarItem(title: look.0, image: UIImage(systemName: look.1), tag: i)
            vc.tabBarItem.accessibilityIdentifier = Self.ids[i]
            return vc
        }
        web.onLoad = { [weak self] in self?.pageLoaded() }
        carry(to: 0)
        let edge = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(swipedBack))
        edge.edges = .left
        edge.delegate = self
        web.view.addGestureRecognizer(edge)
        web.webView?.scrollView.panGestureRecognizer.require(toFail: edge)
        cover()
    }

    /// Moves the page to a tab.
    private func carry(to i: Int) {
        guard let host = viewControllers?[i], web.parent !== host else { return }
        web.willMove(toParent: nil)
        web.view.removeFromSuperview()
        web.removeFromParent()
        host.addChild(web)
        web.view.frame = host.view.bounds
        web.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        host.view.addSubview(web.view)
        web.didMove(toParent: host)
    }

    // MARK: the page says which tab is on, and when the bar would be in the way (a dialog, setup, a running mock exam)

    func select(_ id: String, hidden: Bool) {
        if let i = Self.ids.firstIndex(of: id), selectedIndex != i { selectedIndex = i; carry(to: i) }
        guard hidden != asleep else { return }
        asleep = hidden
        if #available(iOS 18.0, *) { setTabBarHidden(hidden, animated: !UIAccessibility.isReduceMotionEnabled) } else { tabBar.isHidden = hidden }
    }

    func tabBarController(_ tabBarController: UITabBarController, didSelect vc: UIViewController) {
        carry(to: vc.tabBarItem.tag)
        web.klaar?.notifyListeners("tab", data: ["id": Self.ids[vc.tabBarItem.tag]])
    }

    // MARK: swipe from the left edge to go back, with the same slide as any other app

    @objc private func swipedBack(_ g: UIScreenEdgePanGestureRecognizer) {
        guard g.state == .ended, g.translation(in: view).x > 50 || g.velocity(in: view).x > 300 else { return }
        goBack()
    }

    var picture: (UIView) -> UIView? = { $0.snapshotView(afterScreenUpdates: false) }   // the tests take it away

    func goBack(done: ((Bool) -> Void)? = nil) {
        guard let page = web.view else { done?(false); return }
        // The phone has no picture of a screen it has only just drawn. Then the page goes back without the slide.
        let old = picture(page)
        if let old {
            old.frame = page.bounds
            old.layer.shadowOpacity = 0.25
            old.layer.shadowRadius = 12
            page.addSubview(old)
        }
        web.webView?.evaluateJavaScript("!!(window.KLAAR_NATIVE && KLAAR_NATIVE.back())") { result, _ in
            let went = result as? Bool ?? false
            guard went, let old else { old?.removeFromSuperview(); done?(went); return }
            let still = UIAccessibility.isReduceMotionEnabled
            UIView.animate(withDuration: still ? 0.2 : 0.38, delay: 0, usingSpringWithDamping: 1, initialSpringVelocity: 0) {
                if still { old.alpha = 0 } else { old.transform = CGAffineTransform(translationX: page.bounds.width + 20, y: 0) }
            } completion: { _ in old.removeFromSuperview(); done?(true) }
        }
    }

    func gestureRecognizer(_ g: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool { false }

    // MARK: the launch picture stays until the page has drawn itself, so there is no empty moment

    private var curtain: UIView?
    private func cover() {
        guard let v = UIStoryboard(name: "LaunchScreen", bundle: nil).instantiateInitialViewController()?.view else { return }
        v.frame = view.bounds
        v.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        v.isUserInteractionEnabled = false
        view.addSubview(v)
        curtain = v
        DispatchQueue.main.asyncAfter(deadline: .now() + 6) { [weak self] in self?.pageLoaded() }
    }

    private func pageLoaded() {
        guard let v = curtain else { return }
        curtain = nil
        UIView.animate(withDuration: 0.15, animations: { v.alpha = 0 }, completion: { _ in v.removeFromSuperview() })
    }
}

/// Capacitor's web view with Klaar's own plugin. It loads the files packed in the app and nothing else.
final class PageController: CAPBridgeViewController {
    private(set) var klaar: KlaarNative?
    var onLoad: (() -> Void)?
    private var watch: NSKeyValueObservation?

    override func capacitorDidLoad() {
        let k = KlaarNative()
        bridge?.registerPluginInstance(k)
        klaar = k
        webView?.scrollView.bounces = false
        webView?.allowsLinkPreview = false
        webView?.isOpaque = false
        // everything behind the page follows light and dark: iOS 26 shades the edge at the tab bar with the scroll view's colour
        for v in [webView, webView?.scrollView] { v?.backgroundColor = UIColor(named: "Ground") }
        webView?.underPageBackgroundColor = UIColor(named: "Ground")
        watch = webView?.observe(\.isLoading, options: [.new]) { [weak self] w, _ in
            guard !w.isLoading else { return }
            DispatchQueue.main.async { self?.onLoad?() }
            #if DEBUG
            self?.reportStart()
            #endif
        }
        #if DEBUG
        // lets the picture tests start with some progress; left out of the store build
        if let seed = ProcessInfo.processInfo.environment["KLAAR_SEED"] {
            webView?.configuration.userContentController.addUserScript(WKUserScript(source: seed, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        }
        #endif
    }

    #if DEBUG
    /// For store/ci/ios.sh: how long opening took, from the start of the process and by the page's own clock.
    private var reported = false
    private func reportStart() {
        webView?.evaluateJavaScript("window.KLAAR && document.readyState === 'complete' ? performance.now() : null") { [weak self] v, _ in
            guard let self, let page = v as? Double, !self.reported else { return }
            self.reported = true
            var info = kinfo_proc(), size = MemoryLayout<kinfo_proc>.stride
            var name = [CTL_KERN, KERN_PROC, KERN_PROC_PID, getpid()]
            guard sysctl(&name, 4, &info, &size, nil, 0) == 0 else { return }
            let began = info.kp_proc.p_starttime
            let total = Date.now.timeIntervalSince1970 - Double(began.tv_sec) - Double(began.tv_usec) / 1e6
            fputs(String(format: "KLAAR_READY %.1f s after the app was opened, %.1f s of that in the page\n", total, page / 1000), stderr)
        }
    }
    #endif
}

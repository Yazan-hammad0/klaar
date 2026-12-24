import Capacitor
import SwiftUI

@main
struct KlaarApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup {
            Tabs()
                .ignoresSafeArea()
                .onOpenURL { SceneDelegateProxy.shared.handle(openURL: $0) }   // a widget or the exam timer was tapped
        }
    }
}

struct Tabs: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> TabsController { TabsController() }
    func updateUIViewController(_ vc: TabsController, context: Context) {}
}

final class AppDelegate: NSObject, UIApplicationDelegate {
    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let c = UISceneConfiguration(name: nil, sessionRole: session.role)
        c.delegateClass = SceneDelegate.self
        return c
    }
}

/// Only for the two choices when you hold the app icon. SwiftUI owns the window and the links.
final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        if let item = options.shortcutItem { Route.shared.go(item.type) }
    }

    func windowScene(_ windowScene: UIWindowScene, performActionFor item: UIApplicationShortcutItem, completionHandler: @escaping (Bool) -> Void) {
        Route.shared.go(item.type)
        completionHandler(true)
    }
}

/// Where to go in the app, from outside the page. Kept until the page is ready to listen.
@MainActor
final class Route {
    static let shared = Route()
    private var waiting: String?
    var send: ((String) -> Void)? {
        didSet { if let w = waiting, let send { waiting = nil; send(w) } }
    }

    func go(_ place: String) {
        if let send { send(place) } else { waiting = place }
    }
}

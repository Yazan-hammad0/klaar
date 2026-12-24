import AppIntents

struct StartQuestions: AppIntent {
    static var title: LocalizedStringResource = "Start 10 questions"
    static var description = IntentDescription("Opens Klaar with ten practice questions from the lessons you have done.")
    static var openAppWhenRun = true

    @MainActor func perform() async throws -> some IntentResult {
        Route.shared.go(Place.practice.rawValue)
        return .result()
    }
}

struct StartMockExam: AppIntent {
    static var title: LocalizedStringResource = "Start a mock exam"
    static var description = IntentDescription("Opens Klaar and starts a full mock exam: 50 questions in 30 minutes.")
    static var openAppWhenRun = true

    @MainActor func perform() async throws -> some IntentResult {
        Route.shared.go(Place.mock.rawValue)
        return .result()
    }
}

/// Works in Spotlight, Siri and the Shortcuts app without any setting up.
struct KlaarShortcuts: AppShortcutsProvider {
    static var shortcutTileColor: ShortcutTileColor { .navy }

    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: StartQuestions(), phrases: ["Start 10 questions in \(.applicationName)", "Start ten questions in \(.applicationName)", "Practise with \(.applicationName)"],
                    shortTitle: "Start 10 questions", systemImageName: "checkmark.circle")
        AppShortcut(intent: StartMockExam(), phrases: ["Start a mock exam in \(.applicationName)", "Start a \(.applicationName) mock exam"],
                    shortTitle: "Start a mock exam", systemImageName: "timer")
    }
}

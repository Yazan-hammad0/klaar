import ActivityKit
import SwiftUI

/// What the page tells the phone, kept in the App Group so the widgets can read it. No name, no answers.
/// (Apple already has a type called Progress.)
struct Learned: Codable, Equatable {
    var day = ""      // the day `right` belongs to, yyyy-MM-dd
    var right = 0
    var goal = 30
    var exam = ""     // only a date the person typed, else empty
    var next = ""

    static let key = "progress"
    static var store: UserDefaults? { UserDefaults(suiteName: Bundle.main.object(forInfoDictionaryKey: "KlaarAppGroup") as? String) }

    static func load() -> Learned? {
        guard let data = store?.data(forKey: key) else { return nil }
        return try? JSONDecoder().decode(Learned.self, from: data)
    }

    func save() {
        if let data = try? JSONEncoder().encode(self) { Self.store?.set(data, forKey: Self.key) }
    }

    static func clear() { store?.removeObject(forKey: key) }

    static let format: DateFormatter = {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        return f
    }()

    /// Yesterday's answers are not today's.
    func right(on date: Date) -> Int { day == Self.format.string(from: date) ? right : 0 }

    /// Whole days to the exam: 0 on the day itself, nothing before a date is typed or after it has passed.
    func daysToExam(from date: Date) -> Int? {
        guard let exam = Self.format.date(from: exam) else { return nil }
        let cal = Calendar.current
        let n = cal.dateComponents([.day], from: cal.startOfDay(for: date), to: cal.startOfDay(for: exam)).day ?? -1
        return n >= 0 ? n : nil
    }
}

/// The mock exam timer on the lock screen and in the Dynamic Island.
struct MockAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var at: Int
        var answered: Int
        var end: Date
    }
    var title: String
    var total: Int
}

enum Place: String {
    case practice, mock, today, exams

    var url: URL {
        let scheme = Bundle.main.object(forInfoDictionaryKey: "KlaarScheme") as? String ?? "klaardrive"
        return URL(string: "\(scheme)://\(rawValue)")!
    }
}

// MARK: - The look: ink, white road paint, a green light

extension Color {
    static let ink = Color(red: 0x0E / 255, green: 0x17 / 255, blue: 0x26 / 255)
    static let inkSoft = Color(red: 0x18 / 255, green: 0x23 / 255, blue: 0x3A / 255)
    static let light = Color(red: 0x19 / 255, green: 0xB3 / 255, blue: 0x5C / 255)
    static let paint = Color(red: 0xF3 / 255, green: 0xF4 / 255, blue: 0xF1 / 255)
}

extension Font {
    static func display(_ size: CGFloat, relativeTo style: Font.TextStyle = .title) -> Font { .custom("KlaarDisplay", size: size, relativeTo: style) }
    static func reading(_ size: CGFloat, relativeTo style: Font.TextStyle = .footnote) -> Font { .custom("KlaarText", size: size, relativeTo: style) }
}

/// The logo's green light with a check. `on: false` is the light before it switches on.
struct GreenLight: View {
    var on = true
    var body: some View {
        GeometryReader { g in
            let s = g.size.width / 19
            ZStack {
                Circle().fill(on ? Color.light : Color.inkSoft)
                Path { p in
                    p.move(to: CGPoint(x: 5.1 * s, y: 9.8 * s))
                    p.addLine(to: CGPoint(x: 8.1 * s, y: 12.8 * s))
                    p.addLine(to: CGPoint(x: 13.9 * s, y: 6.6 * s))
                }
                .stroke(on ? Color.white : Color.paint.opacity(0.35), style: StrokeStyle(lineWidth: 2.6 * s, lineCap: .round, lineJoin: .round))
            }
        }
        .aspectRatio(1, contentMode: .fit)
        .accessibilityHidden(true)
    }
}

/// Progress as the painted line on a road: the dashes you have driven are green, the ones ahead are dim.
struct RoadLine: View {
    var done: Double
    var dashes = 10
    var height: CGFloat = 5

    var body: some View {
        let lit = done <= 0 ? 0 : max(1, Int((min(1, done) * Double(dashes)).rounded(.down)))
        HStack(spacing: 4) {
            ForEach(0..<dashes, id: \.self) { i in
                RoundedRectangle(cornerRadius: 1.5).fill(i < lit ? Color.light : Color.paint.opacity(0.25))
            }
        }
        .frame(height: height)
        .accessibilityHidden(true)
    }
}

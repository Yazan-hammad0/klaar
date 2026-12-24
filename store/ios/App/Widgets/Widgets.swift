import ActivityKit
import SwiftUI
import WidgetKit

@main
struct KlaarWidgets: WidgetBundle {
    var body: some Widget {
        TodayWidget()
        MockActivity()
    }
}

struct Entry: TimelineEntry {
    var date: Date
    var progress: Progress?
}

struct Source: TimelineProvider {
    private var example: Progress {
        let c = Calendar.current
        return Progress(day: Progress.format.string(from: .now), right: 18, goal: 30, exam: Progress.format.string(from: c.date(byAdding: .day, value: 12, to: .now)!), next: "Learn Priority")
    }
    func placeholder(in context: Context) -> Entry { Entry(date: .now, progress: example) }
    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
        completion(Entry(date: .now, progress: Progress.load() ?? (context.isPreview ? example : nil)))
    }
    /// One picture now and one just after each of the next seven midnights: the countdown stays right without opening the app.
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        let c = Calendar.current, p = Progress.load(), midnight = c.startOfDay(for: .now)
        let later = (1...7).compactMap { c.date(byAdding: .day, value: $0, to: midnight) }.map { Entry(date: $0, progress: p) }
        completion(Timeline(entries: [Entry(date: .now, progress: p)] + later, policy: .atEnd))
    }
}

struct TodayWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "today", provider: Source()) { TodayView(entry: $0) }
            .configurationDisplayName("Today")
            .description("Days to your exam and today's goal.")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

struct TodayView: View {
    @Environment(\.widgetFamily) private var family
    var entry: Entry

    var body: some View {
        let content = WidgetContent(progress: entry.progress, date: entry.date)
        Group {
            switch family {
            case .systemMedium: MediumWidget(content: content)
            case .accessoryCircular: CircularWidget(content: content)
            case .accessoryRectangular: RectangularWidget(content: content)
            case .accessoryInline: Text(content.days == nil ? "Klaar: \(content.today)" : content.days == 0 ? "Exam today" : "Exam in \(content.days!) d, \(content.right)/\(content.goal)")
            default: SmallWidget(content: content)
            }
        }
        .containerBackground(Color.ink, for: .widget)
        .widgetURL(Place.today.url)
    }
}

struct MockActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: MockAttributes.self) { a in
            MockTimer(title: a.attributes.title, total: a.attributes.total, state: a.state, over: a.isStale)
                .activityBackgroundTint(.ink)
                .activitySystemActionForegroundColor(.paint)
                .widgetURL(Place.exams.url)
        } dynamicIsland: { a in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    HStack(spacing: 6) { GreenLight().frame(width: 20); Text("klaar").font(.display(17)) }.padding(.leading, 4)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    MockClock(end: a.state.end).font(.display(26)).frame(maxWidth: 90).padding(.trailing, 4)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Question \(a.state.at) of \(a.attributes.total)").font(.reading(14))
                        RoadLine(done: Double(a.state.answered) / Double(max(1, a.attributes.total)), dashes: 25)
                    }.padding(.horizontal, 4)
                }
            } compactLeading: {
                GreenLight().frame(width: 20)
            } compactTrailing: {
                MockClock(end: a.state.end).font(.display(15)).foregroundStyle(Color.light).frame(maxWidth: 46)
            } minimal: {
                GreenLight().frame(width: 20)
            }
            .widgetURL(Place.exams.url)
            .keylineTint(.light)
        }
    }
}

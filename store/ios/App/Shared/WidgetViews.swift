import SwiftUI
import WidgetKit

/// The widget's pictures, apart from the machinery around them, so the tests can draw them too.
struct WidgetContent {
    var progress: Learned?
    var date: Date

    var right: Int { progress?.right(on: date) ?? 0 }
    var goal: Int { max(1, progress?.goal ?? 30) }
    var days: Int? { progress?.daysToExam(from: date) }
    var share: Double { Double(right) / Double(goal) }
    var done: Bool { right >= goal }

    var today: String { done ? "Goal done today" : "\(right) of \(goal) today" }

    var countdown: (big: String, small: String) {
        switch days {
        case .some(0): return ("Today", "is your exam")
        case .some(1): return ("1", "day to your exam")
        case .some(let n): return ("\(n)", "days to your exam")
        case .none: return ("\(right)", done ? "right today. Goal done" : "right today, goal \(goal)")
        }
    }

    var spoken: String { days == nil ? "\(right) right answers today. Your goal is \(goal)." : "\(countdown.big) \(countdown.small). \(today)." }
}

struct SmallWidget: View {
    var content: WidgetContent
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 6) {
                GreenLight(on: content.done).frame(width: 20)
                Text("klaar").font(.display(17, relativeTo: .headline))
                Spacer(minLength: 0)
            }
            Spacer(minLength: 4)
            Text(content.countdown.big)
                .font(.display(content.days == 0 ? 40 : 58, relativeTo: .largeTitle))
                .tracking(-1.5).lineLimit(1).minimumScaleFactor(0.6)
                .contentTransition(.numericText())
            Text(content.countdown.small).font(.reading(13)).foregroundStyle(Color.paint.opacity(0.75)).lineLimit(1).minimumScaleFactor(0.8)
            Spacer(minLength: 8)
            RoadLine(done: content.share)
            if content.days != nil {
                Text(content.today).font(.reading(12)).padding(.top, 5).lineLimit(1).minimumScaleFactor(0.8)
            }
        }
        .foregroundStyle(Color.paint)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(content.spoken)
    }
}

struct MediumWidget: View {
    var content: WidgetContent
    var body: some View {
        HStack(spacing: 18) {
            SmallWidget(content: content).frame(maxWidth: .infinity)
            VStack(alignment: .leading, spacing: 6) {
                Text("Next").font(.reading(12)).foregroundStyle(Color.paint.opacity(0.75))
                Text(content.progress?.next.isEmpty == false ? content.progress!.next : "Open Klaar to start")
                    .font(.display(16, relativeTo: .headline)).lineLimit(2).minimumScaleFactor(0.8).fixedSize(horizontal: false, vertical: true)
                Spacer(minLength: 0)
                button("10 questions", .practice, fill: .light, text: .ink)
                button("Mock exam", .mock, fill: .inkSoft, text: .paint)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .foregroundStyle(Color.paint)
        }
    }

    private func button(_ title: String, _ place: Place, fill: Color, text: Color) -> some View {
        Link(destination: place.url) {
            Text(title).font(.display(14, relativeTo: .subheadline)).foregroundStyle(text)
                .frame(maxWidth: .infinity, minHeight: 32).background(fill, in: RoundedRectangle(cornerRadius: 10))
        }
    }
}

struct CircularWidget: View {
    var content: WidgetContent
    var body: some View {
        Gauge(value: min(1, content.share)) {
            Text(content.days == nil ? "today" : content.days == 1 ? "day" : "days").font(.reading(9))
        } currentValueLabel: {
            if content.days == 0 { Image(systemName: "checkmark") } else { Text(content.countdown.big).font(.display(18)) }
        }
        .gaugeStyle(.accessoryCircular)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(content.spoken)
    }
}

struct RectangularWidget: View {
    var content: WidgetContent
    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            Text(content.days == nil ? "Klaar" : "\(content.countdown.big) \(content.countdown.small)").font(.display(15, relativeTo: .headline)).lineLimit(1).minimumScaleFactor(0.7)
            Text(content.today).font(.reading(13)).lineLimit(1)
            RoadLine(done: content.share, dashes: 12, height: 4)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(content.spoken)
    }
}

/// The timer on the lock screen while a mock exam runs.
struct MockTimer: View {
    var title: String
    var total: Int
    var state: MockAttributes.ContentState
    var over: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .center) {
                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 6) {
                        GreenLight().frame(width: 18)
                        Text(title).font(.display(16, relativeTo: .headline))
                    }
                    Text(over ? "Time is up. Open Klaar for your result." : "Question \(state.at) of \(total)")
                        .font(.reading(14, relativeTo: .subheadline)).foregroundStyle(Color.paint.opacity(0.8))
                }
                Spacer()
                if !over { MockClock(end: state.end).font(.display(40, relativeTo: .largeTitle)).frame(maxWidth: 130) }
            }
            RoadLine(done: Double(state.answered) / Double(max(1, total)), dashes: 25)
            if !over { Text("\(state.answered) answered").font(.reading(12)).foregroundStyle(Color.paint.opacity(0.8)) }
        }
        .foregroundStyle(Color.paint)
        .padding(16)
    }
}

struct MockClock: View {
    var end: Date
    var body: some View {
        Text(timerInterval: min(Date.now, end)...end, countsDown: true, showsHours: false).monospacedDigit().multilineTextAlignment(.trailing)
    }
}

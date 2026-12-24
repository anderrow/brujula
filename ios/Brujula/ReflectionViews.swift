import SwiftUI

extension Area {
    var symbol: String {
        switch self {
        case .health: return "heart.text.square"
        case .work: return "briefcase"
        case .finances: return "wallet.pass"
        case .family: return "house"
        case .friends: return "person.2"
        case .partner: return "heart"
        case .leisure: return "sun.max"
        case .growth: return "leaf"
        }
    }

    var color: Color {
        let colors: [UInt32] = [0x427F69, 0x608FA3, 0xB38A45, 0xC48469,
                                0x9B8AAD, 0xB56F80, 0x6F9B8E, 0x8C9755]
        return Palette.color(colors[Area.allCases.firstIndex(of: self)!])
    }
}

struct AreaBadge: View {
    let area: Area
    var body: some View {
        Image(systemName: area.symbol)
            .font(.system(.title3).weight(.regular))
            .foregroundStyle(area.color)
            .frame(width: 34, height: 34)
            .background(area.color.opacity(0.08), in: RoundedRectangle(cornerRadius: 11))
            .accessibilityHidden(true)
    }
}

struct RadarView: View {
    let wheel: Wheel
    var comparison: Wheel?
    var select: ((Area) -> Void)?
    var update: ((Area, Int) -> Bool)?
    private struct DragPreview {
        let area: Area
        let score: Int
    }
    @GestureState private var drag: DragPreview?

    var body: some View {
        GeometryReader { geometry in
            let scale = geometry.size.width / 360
            let radius = 113 * scale
            let center = CGPoint(x: geometry.size.width / 2, y: 168 * scale)
            ZStack(alignment: .topLeading) {
                Canvas { context, _ in
                    for level in [2, 4, 6, 8, 10] {
                        let grid = polygon(center: center, radius: radius) { _ in CGFloat(level) / 10 }
                        context.stroke(grid, with: .color(Palette.line), lineWidth: 1)
                        context.draw(Text("\(level)").font(.system(size: 7)).foregroundColor(Palette.muted),
                                     at: CGPoint(x: center.x + 8 * scale, y: center.y - radius * CGFloat(level) / 10))
                    }
                    for index in Area.allCases.indices {
                        var spoke = Path()
                        spoke.move(to: center)
                        spoke.addLine(to: point(index, center, radius))
                        context.stroke(spoke, with: .color(Palette.line), lineWidth: 1)
                    }
                    if let comparison, comparison.average != nil {
                        let outline = polygon(center: center, radius: radius) {
                            CGFloat(comparison.score($0) ?? 0) / 10
                        }
                        context.fill(outline, with: .color(Palette.color(0xC9A58A).opacity(0.08)))
                        context.stroke(outline, with: .color(Palette.color(0xC9A58A)),
                                       style: StrokeStyle(lineWidth: 1.8, dash: [4, 4]))
                    }
                    if wheel.average != nil || drag != nil {
                        let shape = polygon(center: center, radius: radius) { CGFloat(score($0) ?? 0) / 10 }
                        context.fill(shape, with: .color(Palette.green.opacity(0.16)))
                        context.stroke(shape, with: .color(Palette.color(0x427F69)), lineWidth: 2)
                    }
                }
                .contentShape(Rectangle())
                .gesture(SpatialTapGesture().onEnded { tap in
                    let dx = tap.location.x - center.x
                    let dy = tap.location.y - center.y
                    guard hypot(dx, dy) <= radius + 12 else { return }
                    select?(WheelInteraction.area(x: Double(dx), y: Double(dy)))
                })
                .accessibilityHidden(true)

                ForEach(Array(Area.allCases.enumerated()), id: \.element) { index, area in
                    let label = point(index, center, 145 * scale)
                    Group {
                        if let select {
                            Button { select(area) } label: { areaLabel(area) }
                                .buttonStyle(.plain)
                                .accessibilityIdentifier("wheel-area-\(area.rawValue)")
                        } else {
                            areaLabel(area)
                        }
                    }
                    .position(label)
                }

                ForEach(Array(Area.allCases.enumerated()), id: \.element) { index, area in
                    let value = score(area)
                    // Hollow handles invite a first rating without assigning a sample score.
                    let mark = point(index, center, radius * CGFloat(value ?? 5) / 10)
                    if let update {
                        ZStack {
                            Circle().fill(area.color.opacity(drag?.area == area ? 0.15 : 0.001))
                            Circle().fill(value == nil ? Palette.paper : area.color)
                                .frame(width: value == nil ? 10 : 9, height: value == nil ? 10 : 9)
                                .overlay(Circle().stroke(value == nil ? area.color : Palette.paper, lineWidth: 2))
                        }
                        .frame(width: 44, height: 44)
                        .contentShape(Circle())
                        .gesture(DragGesture(minimumDistance: 0, coordinateSpace: .named("radar"))
                            .updating($drag) { gesture, preview, _ in
                                guard hypot(gesture.translation.width, gesture.translation.height) >= 4 else { return }
                                preview = DragPreview(area: area, score: WheelInteraction.score(
                                    x: Double(gesture.location.x - center.x), y: Double(gesture.location.y - center.y),
                                    radius: Double(radius), area: area))
                            }
                            .onEnded { gesture in
                                guard hypot(gesture.translation.width, gesture.translation.height) >= 4 else {
                                    select?(area)
                                    return
                                }
                                _ = update(area, WheelInteraction.score(
                                    x: Double(gesture.location.x - center.x), y: Double(gesture.location.y - center.y),
                                    radius: Double(radius), area: area))
                            })
                        .accessibilityElement(children: .ignore)
                        .accessibilityLabel(localizedFormat("%@ score", area.title))
                        .accessibilityValue(localizedScore(value))
                        .accessibilityHint("Swipe up or down to adjust, or tap the area name to add a reflection.")
                        .accessibilityAdjustableAction { direction in
                            switch direction {
                            case .increment: _ = update(area, min(10, (wheel.score(area) ?? 0) + 1))
                            case .decrement: _ = update(area, max(0, (wheel.score(area) ?? 0) - 1))
                            @unknown default: break
                            }
                        }
                        .accessibilityIdentifier("wheel-handle-\(area.rawValue)")
                        .position(mark)
                    } else if value != nil {
                        Circle().fill(area.color).frame(width: 8, height: 8)
                            .overlay(Circle().stroke(Palette.paper, lineWidth: 2))
                            .position(mark).accessibilityHidden(true)
                    }
                }
            }
            .coordinateSpace(name: "radar")
        }
        .aspectRatio(360.0 / 337.0, contentMode: .fit)
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("life-wheel")
    }

    private func score(_ area: Area) -> Int? {
        drag?.area == area ? drag?.score : wheel.score(area)
    }

    private func areaLabel(_ area: Area) -> some View {
        VStack(spacing: 3) {
            Text(area.title).font(.system(.caption2))
            Text(score(area).map(String.init) ?? "—")
                .font(.system(.caption2).weight(.bold)).foregroundStyle(Palette.ink)
        }
        .foregroundStyle(Palette.ink)
        .lineLimit(1).minimumScaleFactor(0.7)
        .frame(width: 68, height: 44)
        .contentShape(Rectangle())
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(area.title)
        .accessibilityValue(localizedScore(score(area)))
    }

    private func point(_ index: Int, _ center: CGPoint, _ radius: CGFloat) -> CGPoint {
        let angle = Double(index) * .pi / 4 - .pi / 2
        return CGPoint(x: center.x + radius * CGFloat(cos(angle)), y: center.y + radius * CGFloat(sin(angle)))
    }

    private func polygon(center: CGPoint, radius: CGFloat, value: (Area) -> CGFloat) -> Path {
        Path { path in
            for (index, area) in Area.allCases.enumerated() {
                let vertex = point(index, center, radius * value(area))
                if index == 0 { path.move(to: vertex) }
                else { path.addLine(to: vertex) }
            }
            path.closeSubpath()
        }
    }
}

struct AreaEditor: View {
    let area: Area
    let save: (Int?, String) -> Bool
    @Environment(\.dismiss) private var dismiss
    @Environment(\.scenePhase) private var phase
    @Environment(\.dynamicTypeSize) private var typeSize
    @StateObject private var dictation = LocalDictation()
    @State private var score: Int?
    @State private var note: String
    @State private var selection: NSRange
    @State private var focused: Bool
    @State private var showScore: Bool
    @State private var showPrompts = false
    @State private var failed = false
    @State private var atLimit = false
    @State private var overflow: String?

    init(area: Area, wheel: Wheel, writing: Bool, save: @escaping (Int?, String) -> Bool) {
        self.area = area
        self.save = save
        let text = wheel.note(area)
        _score = State(initialValue: wheel.score(area))
        _note = State(initialValue: text)
        _selection = State(initialValue: NSRange(location: text.utf16.count, length: 0))
        _focused = State(initialValue: writing)
        _showScore = State(initialValue: !writing)
    }

    var body: some View {
        NavigationStack {
            GeometryReader { bounds in
                if typeSize.isAccessibilitySize || bounds.size.height < 330 {
                    ScrollViewReader { reader in
                        ScrollView {
                            editor(minimumHeight: 225)
                        }
                        .onChange(of: focused) { editing in
                            if editing { reader.scrollTo("writing", anchor: .bottom) }
                        }
                    }
                } else {
                    editor(minimumHeight: 90)
                }
            }
            .background(Palette.paper)
            .foregroundStyle(Palette.ink)
            .navigationTitle(area.title)
            .navigationBarTitleDisplayMode(.inline)
            .interactiveDismissDisabled(failed)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") {
                        dictation.cancel()
                        if persist() { dismiss() }
                    }
                    .accessibilityIdentifier("editor-toolbar-done")
                }
            }
            .onChange(of: score) { _ in _ = persist() }
            .onChange(of: note) { _ in _ = persist() }
            .onChange(of: focused) { if $0 { showScore = false; showPrompts = false } }
            .onChange(of: phase) { if $0 == .background { dictation.cancel() } }
            .onDisappear { dictation.cancel() }
        }
    }

    private func editor(minimumHeight: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Button {
                focused = false
                showScore.toggle()
                if showScore { showPrompts = false }
            } label: {
                HStack {
                    Image(systemName: showScore ? "chevron.down" : "chevron.right").font(.caption)
                    Text("Score")
                    Text(score.map(String.init) ?? "—")
                        .font(.system(.title3, design: .serif))
                    Text("/ 10").font(.subheadline)
                    Spacer()
                }
                .foregroundStyle(Palette.green)
                .frame(minHeight: 44)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Score")
            .accessibilityValue(localizedScore(score))
            .accessibilityIdentifier("score-panel")
            if showScore { rating }
            Divider()
            ViewThatFits(in: .horizontal) {
                HStack { Text("Your reflection").font(.headline); Spacer(); writingTools }
                HStack { writingTools }
            }
            if showPrompts { prompts }
            if let message = dictation.message {
                Text(message).font(.footnote).fixedSize(horizontal: false, vertical: true)
                    .foregroundStyle(Palette.green).accessibilityIdentifier("voice-status")
            }
            if let overflow {
                Text("The full dictation won’t fit. Copy the part you want to keep.").font(.footnote)
                ScrollView { Text(overflow).textSelection(.enabled) }.frame(maxHeight: 90)
            }
            ReflectionTextView(text: $note, selection: $selection, focused: $focused, atLimit: $atLimit) {
                if dictation.phase != .idle { dictation.cancel() }
                overflow = nil
            }
            .frame(maxWidth: .infinity, minHeight: minimumHeight, maxHeight: .infinity)
            .background(Palette.background, in: RoundedRectangle(cornerRadius: 16))
            .overlay(RoundedRectangle(cornerRadius: 16).stroke(focused ? Palette.green : Palette.line, lineWidth: 1.5))
            .id("writing")
            HStack {
                Text(failed ? localized("Changes could not be saved") : localized("Saved"))
                Spacer()
                Text(verbatim: count)
                    .monospacedDigit()
            }
            .font(.caption).foregroundStyle(failed ? .red : Palette.muted)
            if atLimit || note.utf16.count > Wheel.maximumNoteLength {
                Text("Keep notes to 20,000 characters or fewer.").font(.footnote).foregroundStyle(.red)
            } else if failed {
                Text("Your edits are still here. Tap Done to try saving again.")
                    .font(.footnote).foregroundStyle(.red)
            }
        }
        .padding(.horizontal, 20).padding(.bottom, 10)
    }

    private var count: String {
        let format = IntegerFormatStyle<Int>.number.locale(AppLanguage.load().locale)
        return note.utf16.count.formatted(format) + " / " + Wheel.maximumNoteLength.formatted(format)
    }

    private var rating: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("How do you feel about this area?").font(.subheadline)
            HStack(spacing: 12) {
                Button { score = score.map { max(0, $0 - 1) } ?? 5 } label: { stepper("minus") }
                    .accessibilityLabel(localizedFormat("%@ minus one", area.title))
                    .disabled(score == 0)
                Slider(value: Binding(get: { Double(score ?? 5) }, set: { score = Int($0) }), in: 0...10, step: 1)
                    .accessibilityLabel(localizedFormat("%@ score", area.title))
                    .accessibilityValue(localizedScore(score))
                    .accessibilityIdentifier("score-slider")
                Button { score = score.map { min(10, $0 + 1) } ?? 5 } label: { stepper("plus") }
                    .accessibilityLabel(localizedFormat("%@ plus one", area.title))
                    .disabled(score == 10)
            }
            .buttonStyle(.plain)
            HStack {
                Text("0 · Not well at all")
                Spacer()
                Text("10 · Very well")
            }
            .font(.caption).foregroundStyle(Palette.muted)
        }
    }

    @ViewBuilder private var writingTools: some View {
        Button {
            focused = false
            showPrompts.toggle()
            if showPrompts { showScore = false }
        } label: {
            Label("Prompts", systemImage: "book").frame(minHeight: 44)
        }
        .accessibilityLabel("Reflection prompts")
        .accessibilityIdentifier("toggle-prompts")
        .accessibilityAddTraits(showPrompts ? [.isSelected] : [])
        .font(.subheadline.weight(.semibold))
        Button {
            if dictation.active {
                dictation.stop()
            } else {
                overflow = nil
                showScore = false
                showPrompts = false
                focused = true
                let insertionPoint = selection
                dictation.start { insertDictation($0, at: insertionPoint) }
            }
        } label: {
            Label(dictation.active ? localized("Stop") : localized("Dictate"),
                  systemImage: dictation.active ? "stop.fill" : "mic")
                .font(.subheadline.weight(.semibold)).padding(.horizontal, 12).frame(minHeight: 44)
                .foregroundStyle(dictation.active ? Color.white : Palette.green)
                .background(dictation.active ? Palette.green : Palette.pale, in: Capsule())
        }
        .disabled(dictation.phase == .finishing)
        .accessibilityIdentifier("dictate")
    }

    private var prompts: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("What have you done recently to improve this area of your life?")
                .accessibilityIdentifier("reflection-prompt-actions")
            Text("What else could you have tried, or what got in the way?")
                .accessibilityIdentifier("reflection-prompt-possibilities")
            Text("What small step would you like to take next?")
                .accessibilityIdentifier("reflection-prompt-next-step")
        }
        .font(.subheadline)
        .fixedSize(horizontal: false, vertical: true)
        .padding(14).frame(maxWidth: .infinity, alignment: .leading)
        .background(Palette.pale, in: RoundedRectangle(cornerRadius: 14))
    }

    private func insertDictation(_ words: String, at insertionPoint: NSRange) {
        guard let edit = Wheel.dictatedEdit(note, selection: insertionPoint, words: words) else {
            overflow = words
            return
        }
        selection = NSRange(location: edit.caret, length: 0)
        note = edit.text
        focused = true
    }

    private func stepper(_ symbol: String) -> some View {
        Image(systemName: symbol).font(.system(.title3))
            .frame(width: 47, height: 47).foregroundStyle(Palette.green)
            .background(Palette.pale, in: Circle())
    }

    @discardableResult
    private func persist() -> Bool {
        guard note.utf16.count <= Wheel.maximumNoteLength else { failed = true; return false }
        failed = !save(score, note)
        return !failed
    }
}

// UITextView exposes the insertion point on every supported version of iOS.
private struct ReflectionTextView: UIViewRepresentable {
    @Binding var text: String
    @Binding var selection: NSRange
    @Binding var focused: Bool
    @Binding var atLimit: Bool
    let onEdit: () -> Void

    func makeCoordinator() -> Coordinator { Coordinator(self) }

    func makeUIView(context: Context) -> UITextView {
        let view = UITextView()
        view.font = .preferredFont(forTextStyle: .body)
        view.adjustsFontForContentSizeCategory = true
        view.backgroundColor = .clear
        view.textColor = UIColor(Palette.ink)
        view.textContainerInset = UIEdgeInsets(top: 14, left: 10, bottom: 14, right: 10)
        view.accessibilityIdentifier = "area-note"
        view.accessibilityLabel = localized("Your reflection")
        view.delegate = context.coordinator
        return view
    }

    func updateUIView(_ view: UITextView, context: Context) {
        let coordinator = context.coordinator
        coordinator.parent = self
        if view.text != text {
            coordinator.updating = true
            view.text = text
            view.selectedRange = selection
            view.scrollRangeToVisible(selection)
            coordinator.updating = false
        }
        if focused != view.isFirstResponder {
            DispatchQueue.main.async {
                guard view.window != nil else { return }
                if coordinator.parent.focused { view.becomeFirstResponder() }
                else { view.resignFirstResponder() }
            }
        }
    }

    final class Coordinator: NSObject, UITextViewDelegate {
        var parent: ReflectionTextView
        var updating = false
        init(_ parent: ReflectionTextView) { self.parent = parent }
        func textView(_ view: UITextView, shouldChangeTextIn range: NSRange, replacementText text: String) -> Bool {
            if text.utf16.count > range.length && view.text.utf16.count - range.length + text.utf16.count > Wheel.maximumNoteLength {
                parent.atLimit = true
                return false
            }
            return true
        }
        func textViewDidChange(_ view: UITextView) {
            guard !updating else { return }
            parent.atLimit = false
            parent.onEdit()
            parent.selection = view.selectedRange
            parent.text = view.text
        }
        func textViewDidChangeSelection(_ view: UITextView) {
            if !updating { parent.selection = view.selectedRange }
        }
        func textViewDidBeginEditing(_ view: UITextView) { parent.focused = true }
        func textViewDidEndEditing(_ view: UITextView) { parent.focused = false }
    }
}

struct HistoryDetail: View {
    let entry: CheckIn
    @EnvironmentObject private var store: ReflectionStore
    @Environment(\.dismiss) private var dismiss
    @State private var comparison = ""
    @State private var action: Action?
    private enum Action: String, Identifiable {
        case replace, delete
        var id: String { rawValue }
        var title: String { self == .replace ? localized("Replace current draft?") : localized("Delete this check-in?") }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                if let date = entry.date { Text(date, format: .dateTime.year().month().day().hour().minute()).foregroundStyle(.secondary) }
                Picker("Compare with", selection: $comparison) {
                    Text("No comparison").tag("")
                    ForEach(store.state.history.reversed().filter { $0.id != entry.id }) { item in
                        Text(item.displayTitle).tag(item.id)
                    }
                }
                RadarView(wheel: entry.wheel, comparison: other?.wheel)
                if let other { Label("Dashed line: \(other.displayTitle)", systemImage: "minus").foregroundStyle(.secondary) }
                ForEach(Area.allCases) { area in
                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            AreaBadge(area: area)
                            Text(area.title)
                            Spacer()
                            if let score = entry.wheel.score(area) {
                                if let otherScore = other?.wheel.score(area) { Text("\(score)/10 · compared with \(otherScore)/10") }
                                else { Text("\(score)/10") }
                            }
                        }
                        if !entry.wheel.note(area).isEmpty { Text(entry.wheel.note(area)).foregroundStyle(.secondary) }
                    }
                    Divider()
                }
                Button("Use as draft") { action = .replace }.buttonStyle(.bordered)
                Button("Delete check-in", role: .destructive) { action = .delete }
            }
            .padding()
        }
        .navigationTitle(entry.displayTitle)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar(.visible, for: .navigationBar)
        .background(Palette.background)
        .alert(item: $action) { action in
            Alert(title: Text(action.title),
                  message: Text(action == .replace ? localized("Your current scores and notes will be replaced. History will be kept.") : localized("This check-in and its notes will be removed from history.")),
                  primaryButton: .destructive(Text(action == .replace ? localized("Replace draft") : localized("Delete"))) {
                var candidate = store.state
                switch action {
                case .replace: candidate.draft = entry.wheel
                case .delete: candidate.history.removeAll { $0.id == entry.id }
                }
                if store.commit(candidate) { dismiss() }
            }, secondaryButton: .cancel())
        }
    }

    private var other: CheckIn? { store.state.history.first { $0.id == comparison } }
}

struct ReminderEditor: View {
    @EnvironmentObject private var reminders: ReminderStore
    @Environment(\.dismiss) private var dismiss
    @State private var config: ReminderSchedule
    @State private var time: Date
    @State private var failure: String?

    init(schedule: ReminderSchedule) {
        _config = State(initialValue: schedule)
        _time = State(initialValue: Calendar.current.date(bySettingHour: schedule.hour, minute: schedule.minute, second: 0, of: .now) ?? .now)
    }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    Label("A little space to come back to yourself.", systemImage: "bell")
                        .foregroundStyle(Palette.green)
                    Text("Choose a daily, weekly, or monthly reminder. Notifications contain no scores or notes.")
                        .font(.footnote).foregroundStyle(Palette.muted)
                }
                Section {
                    Toggle("Enable reminder", isOn: $config.enabled)
                        .accessibilityIdentifier("reminder-enabled")
                    if config.enabled {
                        Picker("Frequency", selection: $config.frequency) {
                            ForEach(ReminderSchedule.Frequency.allCases) { item in Text(item.title).tag(item) }
                        }
                        .accessibilityIdentifier("reminder-frequency")
                        if config.frequency == .weekly {
                            Picker("Day of the week", selection: $config.weekday) {
                                ForEach(Array(AppLanguage.load().calendar.weekdaySymbols.enumerated()), id: \.offset) { index, day in
                                    Text(day).tag(index + 1)
                                }
                            }
                        }
                        if config.frequency == .monthly {
                            Picker("Day of the month", selection: $config.monthDay) {
                                ForEach(1...31, id: \.self) { day in Text(day, format: .number).tag(day) }
                            }
                            Text("If the chosen day does not exist, the reminder uses the last day of the month.")
                                .font(.footnote).foregroundStyle(.secondary)
                        }
                        DatePicker("Time", selection: $time, displayedComponents: .hourAndMinute)
                            .accessibilityIdentifier("reminder-time")
                    }
                }
                if reminders.schedule.enabled, !reminders.registrationFailed, let next = reminders.nextDate {
                    Section("Next scheduled reminder") {
                        Text(next, format: .dateTime.month().day().hour().minute())
                            .accessibilityIdentifier("reminder-next-date")
                    }
                }
                if let failure {
                    Section { Text(failure).foregroundStyle(.red) }
                }
                Section {
                    if !reminders.canNotify {
                        Text("When you save an enabled reminder, iPhone asks for notification permission. If notifications are blocked, enable them in Settings.")
                            .font(.footnote).foregroundStyle(Palette.muted)
                    }
                    if let url = URL(string: UIApplication.openSettingsURLString) {
                        Link("Open iPhone Settings", destination: url)
                    }
                }
            }
            .scrollContentBackground(.hidden)
            .background(Palette.background)
            .navigationTitle(localized("Reflection reminder"))
            .navigationBarTitleDisplayMode(.inline)
            .interactiveDismissDisabled(reminders.busy)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }.disabled(reminders.busy)
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") {
                        Task {
                            let parts = Calendar.current.dateComponents([.hour, .minute], from: time)
                            config.hour = parts.hour ?? 20
                            config.minute = parts.minute ?? 0
                            if await reminders.save(config) { dismiss() }
                            else {
                                failure = reminders.error ?? localized("Wait for the current update and try again.")
                                reminders.error = nil
                            }
                        }
                    }
                    .disabled(reminders.busy)
                    .accessibilityIdentifier("save-reminder")
                }
            }
        }
    }
}

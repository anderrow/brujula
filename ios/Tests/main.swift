import Foundation

func require(_ condition: Bool, _ message: String) {
    if !condition {
        FileHandle.standardError.write(Data((message + "\n").utf8))
        exit(1)
    }
}

let empty = ReflectionState()
var longNote = ReflectionState()
let fullText = String(repeating: "a", count: 19_998) + "🌱"
longNote.draft.notes["health"] = fullText
let roundTrip = try ReflectionState.decode(longNote.encoded())
require(roundTrip.draft.note(.health) == fullText, "Accept the full note limit across backup and restore.")
longNote.draft.notes["health"] = fullText + "!"
require(!longNote.draft.valid(allowUnanswered: true), "Reject oversized notes without truncating them.")
let edit = Wheel.dictatedEdit("A long walk.", selection: NSRange(location: 2, length: 4), words: "quiet")
require(edit?.text == "A quiet walk." && edit?.caret == 7, "Dictation must replace only the selected text.")
let insertion = Wheel.dictatedEdit("🌱.", selection: NSRange(location: 2, length: 0), words: "today")
require(insertion?.text == "🌱 today." && insertion?.caret == 8, "Respect Unicode input and punctuation.")
require(Wheel.dictatedEdit(fullText, selection: NSRange(location: 20_000, length: 0), words: "more") == nil,
        "A voice result cannot displace text when the note is full.")
let languageDomain = "BrujulaLanguageTests.\(UUID().uuidString)"
let languageDefaults = UserDefaults(suiteName: languageDomain)!
defer { languageDefaults.removePersistentDomain(forName: languageDomain) }
require(AppLanguage.load(from: languageDefaults) == .system, "A new language preference must follow the phone.")
languageDefaults.set("es", forKey: AppLanguage.preferenceKey)
require(AppLanguage.load(from: languageDefaults) == .spanish, "An explicit Spanish preference must persist.")
languageDefaults.set("unsupported", forKey: AppLanguage.preferenceKey)
require(AppLanguage.load(from: languageDefaults) == .system, "Unsupported language preferences must fall back safely.")
require(AppLanguage.english.code == "en" && AppLanguage.spanish.code == "es", "Language preferences must map to supported resources.")
for (index, area) in Area.allCases.enumerated() {
    let angle = Double(index) * .pi / 4 - .pi / 2
    let x = cos(angle), y = sin(angle)
    require(WheelInteraction.area(x: x, y: y) == area, "A wheel tap must select the nearest area on every axis.")
    for value in 0...10 {
        require(WheelInteraction.score(x: x * Double(value) * 11.3, y: y * Double(value) * 11.3,
                                       radius: 113, area: area) == value,
                "Dragging must preserve intentional zero and all ten score levels on every axis.")
        require(WheelInteraction.score(x: x * Double(value) * 5.65, y: y * Double(value) * 5.65,
                                       radius: 56.5, area: area) == value,
                "The drag score must be independent of screen size.")
    }
    require(WheelInteraction.score(x: -x * 200, y: -y * 200, radius: 113, area: area) == 0,
            "Dragging across the center must clamp to zero.")
    require(WheelInteraction.score(x: x * 300, y: y * 300, radius: 113, area: area) == 10,
            "Dragging beyond the wheel must clamp to ten.")
}
require(empty.draft.scores.values.allSatisfy { $0 == nil }, "Interactive handles must not prepopulate draft scores.")
let encoded = try empty.encoded()
let decoded = try ReflectionState.decode(encoded)
require(decoded == empty && decoded.draft.average == nil, "A new install must be empty after a disk round trip.")
let json = try JSONSerialization.jsonObject(with: encoded) as! [String: Any]
let draft = json["draft"] as! [String: Any]
let scores = draft["scores"] as! [String: Any]
require(scores.count == 8 && scores.values.allSatisfy { $0 is NSNull }, "Android backups require explicit nulls for unrated areas.")

let backup = try Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1]))
let encrypted = try Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1] + ".encrypted"))
let webBackup = try JSONDecoder().decode(PrivateBackup.self, from: encrypted)
let fixtureKey = PrivateBackup.displayKey(Data((0..<32).map { UInt8($0) }))
let webState = try webBackup.restore(key: fixtureKey.lowercased().replacingOccurrences(of: "-", with: " "))
require(webState.draft.note(.health) == String(repeating: "🌱", count: 10_000) &&
        webState.history.first?.wheel.note(.health) == "Walk by the canal.", "Read encrypted web backups without losing history.")
var returning = webState
returning.draft.notes["work"] = "Added on iPhone"
let returned = try PrivateBackup.seal(returning.encoded(), key: PrivateBackup.parseKey(fixtureKey))
try returned.write(to: URL(fileURLWithPath: CommandLine.arguments[1] + ".iphone"))
let deviceKey = PrivateBackup.generateKey()
let deviceBackup = try PrivateBackup.seal(webState.encoded(), key: deviceKey)
let deviceFile = try JSONDecoder().decode(PrivateBackup.self, from: deviceBackup)
let deviceState = try deviceFile.restore(key: PrivateBackup.displayKey(deviceKey))
require(deviceState == webState, "Private iPhone backups must preserve the entire state.")
require((try? deviceFile.restore(key: fixtureKey)) == nil, "A different key cannot restore a backup.")
var damaged = deviceFile.payload
damaged[12] ^= 1
let unreadable = PrivateBackup(format: deviceFile.format, payload: damaged)
require((try? unreadable.restore(key: PrivateBackup.displayKey(deviceKey))) == nil, "Reject damaged backups.")

let testFolder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
try FileManager.default.createDirectory(at: testFolder, withIntermediateDirectories: false)
defer { try? FileManager.default.removeItem(at: testFolder) }
let otherFile = testFolder.appendingPathComponent("brujula-another-installation.json")
try Data("Unrelated".utf8).write(to: otherFile)
var folder = try BackupFolder(testFolder)
var folderState = webState
for index in 1...4 {
    folderState.draft.notes["work"] = "Revision \(index)"
    try folder.write(folderState.encoded(), key: deviceKey, force: false)
    try folder.rotate()
    // Reopen the stored bookmark and file list as a new launch would.
    folder = try JSONDecoder().decode(BackupFolder.self, from: JSONEncoder().encode(folder))
}
let names = try FileManager.default.contentsOfDirectory(atPath: testFolder.path)
require(names.count == 4 && names.contains(otherFile.lastPathComponent) && folder.files.count == 3,
        "Keep the latest three files without touching another installation.")
for (index, name) in folder.files.enumerated() {
    let data = try LocalFiles.read(testFolder.appendingPathComponent(name), limit: PrivateBackup.maximumFileBytes)
    let file = try JSONDecoder().decode(PrivateBackup.self, from: data)
    let state = try file.restore(key: PrivateBackup.displayKey(deviceKey))
    require(state.draft.note(.work) == "Revision \(4 - index)", "Each retained version must restore.")
}
let recent = folder.files
try folder.write(folderState.encoded(), key: deviceKey, force: false)
require(folder.files == recent, "Reopening an unchanged draft must not displace a backup.")
var restored = try ReflectionState.decode(backup)
require(restored.version == 2 && restored.locale == "en", "The Android backup must migrate to the iPhone format.")
require(restored.draft.score(.health) == 0 && restored.draft.note(.health) == "Walk by the canal.", "Android scores and notes must survive migration.")
require(restored.history.count == 1 && restored.history[0].date != nil, "Android check-in history must survive migration.")
restored.draft.notes[Area.health.rawValue] = "A different note."
require(restored.history[0].wheel.note(.health) == "Walk by the canal.", "Editing the draft must not change a saved check-in.")
restored.history.append(restored.history[0])
do {
    _ = try ReflectionState.decode(restored.encoded())
    require(false, "Duplicate check-in IDs must be rejected.")
} catch {}

var calendar = Calendar(identifier: .gregorian)
calendar.timeZone = TimeZone(identifier: "Europe/Amsterdam")!
let now = calendar.date(from: DateComponents(year: 2028, month: 1, day: 31, hour: 23))!
var schedule = ReminderSchedule()
require(!schedule.enabled && schedule.repeatingComponents()?.hour == 20, "Daily reminders must start disabled.")
schedule.frequency = .weekly
schedule.weekday = 7
require(schedule.repeatingComponents()?.weekday == 7, "Weekly reminders must preserve the selected weekday.")
schedule.frequency = .monthly
schedule.monthDay = 28
require(schedule.repeatingComponents()?.day == 28, "A monthly day present in every month can repeat directly.")
schedule.monthDay = 31
let dates = schedule.upcomingMonthDates(after: now, calendar: calendar, count: 3)
require(dates.map { calendar.component(.day, from: $0) } == [29, 31, 30], "Monthly reminders must clamp short months, including leap February.")
require(dates.allSatisfy { calendar.component(.hour, from: $0) == 20 }, "Reminders must keep local time across the daylight-saving transition.")

let file = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
defer { try? FileManager.default.removeItem(at: file) }
try LocalFiles.write(encoded, to: file)
let fileData = try LocalFiles.read(file)
require(fileData == encoded, "Atomic file storage must round-trip.")
do {
    _ = try LocalFiles.read(file, limit: encoded.count - 1)
    require(false, "Reading a file above the limit must fail.")
} catch {}
print("iPhone data, Android backup compatibility, and reminder checks passed.")

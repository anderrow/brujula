import Foundation
import CryptoKit

enum Area: String, CaseIterable, Identifiable, Codable {
    case health, work, finances, family, friends, partner, leisure, growth
    var id: String { rawValue }
    var title: String {
        switch self {
        case .health: return localized("Health")
        case .work: return localized("Work")
        case .finances: return localized("Finances")
        case .family: return localized("Family")
        case .friends: return localized("Friends")
        case .partner: return localized("Partner")
        case .leisure: return localized("Leisure")
        case .growth: return localized("Growth")
        }
    }
}

// Shared by touch interaction and the platform-independent geometry checks.
enum WheelInteraction {
    static func area(x: Double, y: Double) -> Area {
        let turn = (atan2(y, x) + .pi / 2 + 2 * .pi).truncatingRemainder(dividingBy: 2 * .pi)
        let index = Int((turn / (.pi / 4)).rounded()) % Area.allCases.count
        return Area.allCases[index]
    }

    static func score(x: Double, y: Double, radius: Double, area: Area) -> Int {
        guard radius > 0, radius.isFinite, x.isFinite, y.isFinite else { return 0 }
        let index = Area.allCases.firstIndex(of: area)!
        let angle = Double(index) * .pi / 4 - .pi / 2
        let projection = x * cos(angle) + y * sin(angle)
        return Int(max(0, min(10, (projection / radius * 10).rounded())))
    }
}

struct Wheel: Codable, Equatable {
    static let maximumNoteLength = 20_000
    var scores = Dictionary(uniqueKeysWithValues: Area.allCases.map { ($0.rawValue, nil as Int?) })
    var notes = Dictionary(uniqueKeysWithValues: Area.allCases.map { ($0.rawValue, "") })

    func score(_ area: Area) -> Int? { scores[area.rawValue] ?? nil }
    func note(_ area: Area) -> String { notes[area.rawValue] ?? "" }

    static func dictatedEdit(_ note: String, selection: NSRange, words: String) -> (text: String, caret: Int)? {
        guard !words.isEmpty, let range = Range(selection, in: note) else { return nil }
        let before = String(note[..<range.lowerBound])
        let after = String(note[range.upperBound...])
        var prefix = before
        if let last = before.last, let first = words.first, !last.isWhitespace,
           !"(¿¡“".contains(last), !".,;:!?)".contains(first) { prefix.append(" ") }
        prefix += words
        if let next = after.first, !next.isWhitespace, !".,;:!?)".contains(next) { prefix.append(" ") }
        guard prefix.utf16.count + after.utf16.count <= maximumNoteLength else { return nil }
        return (prefix + after, prefix.utf16.count)
    }

    var average: Double? {
        let values = Area.allCases.compactMap(score)
        return values.isEmpty ? nil : Double(values.reduce(0, +)) / Double(values.count)
    }
    var complete: Bool { Area.allCases.allSatisfy { score($0) != nil } }

    func valid(allowUnanswered: Bool) -> Bool {
        let keys = Set(Area.allCases.map(\.rawValue))
        return Set(scores.keys) == keys && Set(notes.keys) == keys &&
            Area.allCases.allSatisfy { area in
                (score(area).map { (0...10).contains($0) } ?? allowUnanswered) &&
                note(area).utf16.count <= Self.maximumNoteLength
            }
    }
}

struct CheckIn: Codable, Identifiable, Equatable {
    var id: String
    var at: String
    var title: String
    var displayTitle: String { title.isEmpty ? localized("My check-in") : title }
    var scores: [String: Int?]
    var notes: [String: String]
    var wheel: Wheel { Wheel(scores: scores, notes: notes) }
    var date: Date? {
        let iso = ISO8601DateFormatter()
        iso.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let date = iso.date(from: at) { return date }
        iso.formatOptions = [.withInternetDateTime]
        return iso.date(from: at)
    }

    init(wheel: Wheel, title: String, now: Date = .now) {
        id = UUID().uuidString.lowercased()
        at = ISO8601DateFormatter().string(from: now)
        self.title = title
        scores = wheel.scores
        notes = wheel.notes
    }
}

struct ReflectionState: Codable, Equatable {
    static let maximumBytes = 8_000_000
    static let maximumHistory = 5000
    var version = 2
    var locale = "en"
    var draft = Wheel()
    var history: [CheckIn] = []

    static func decode(_ data: Data) throws -> Self {
        guard data.count <= maximumBytes else { throw ReflectionError.tooLarge }
        var state = try JSONDecoder().decode(Self.self, from: data)
        guard (1...2).contains(state.version), ["en", "es"].contains(state.locale),
              state.draft.valid(allowUnanswered: true), state.history.count <= maximumHistory else {
            throw ReflectionError.invalidBackup
        }
        var ids = Set<String>()
        guard state.history.allSatisfy({
            !$0.id.isEmpty && ids.insert($0.id).inserted && $0.title.utf16.count <= 80 &&
            $0.date != nil && $0.wheel.valid(allowUnanswered: false)
        }) else { throw ReflectionError.invalidBackup }
        state.version = 2
        state.locale = "en"
        return state
    }

    func encoded() throws -> Data {
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.sortedKeys, .withoutEscapingSlashes]
        let data = try encoder.encode(self)
        guard data.count <= Self.maximumBytes else { throw ReflectionError.tooLarge }
        return data
    }
}

struct PrivateBackup: Codable {
    static let identifier = "brujula-secure-v1"
    static let maximumFileBytes = 11_000_000
    let format: String
    let payload: Data

    static func generateKey() -> Data {
        SymmetricKey(size: .bits256).withUnsafeBytes { Data($0) }
    }

    static func displayKey(_ key: Data) -> String {
        stride(from: 0, to: key.count, by: 4).map { offset in
            key[offset..<offset + 4].map { String(format: "%02X", $0) }.joined()
        }.joined(separator: "-")
    }

    static func parseKey(_ text: String) throws -> Data {
        let hex = text.filter { !$0.isWhitespace && $0 != "-" }
        guard hex.utf8.count == 64, hex.allSatisfy({ $0.isASCII && $0.isHexDigit }) else {
            throw ReflectionError.invalidBackup
        }
        var result = Data()
        var rest = hex[...]
        while !rest.isEmpty {
            guard let byte = UInt8(rest.prefix(2), radix: 16) else { throw ReflectionError.invalidBackup }
            result.append(byte)
            rest = rest.dropFirst(2)
        }
        return result
    }

    static func seal(_ data: Data, key: Data) throws -> Data {
        guard data.count <= ReflectionState.maximumBytes, key.count == 32 else { throw ReflectionError.invalidBackup }
        let box = try AES.GCM.seal(data, using: SymmetricKey(data: key), authenticating: Data(identifier.utf8))
        guard let combined = box.combined else { throw ReflectionError.invalidBackup }
        let encoder = JSONEncoder()
        encoder.outputFormatting = .withoutEscapingSlashes
        return try encoder.encode(PrivateBackup(format: identifier, payload: combined))
    }

    func restore(key: String) throws -> ReflectionState {
        guard format == Self.identifier, (28...ReflectionState.maximumBytes + 28).contains(payload.count) else {
            throw ReflectionError.invalidBackup
        }
        let box = try AES.GCM.SealedBox(combined: payload)
        let data = try AES.GCM.open(box, using: SymmetricKey(data: Self.parseKey(key)),
                                    authenticating: Data(Self.identifier.utf8))
        return try ReflectionState.decode(data)
    }
}

enum ReflectionError: LocalizedError {
    case invalidBackup, tooLarge, incomplete, historyFull
    var errorDescription: String? {
        switch self {
        case .invalidBackup: return localized("This file is not a valid Brújula backup.")
        case .tooLarge: return localized("This data exceeds Brújula’s 8 MB limit.")
        case .incomplete: return localized("Rate all eight areas before saving a check-in.")
        case .historyFull: return localized("The history is full. Export a backup before deleting an older check-in.")
        }
    }
}

enum LocalFiles {
    static func directory() throws -> URL {
        var directory = try FileManager.default.url(for: .applicationSupportDirectory,
            in: .userDomainMask, appropriateFor: nil, create: true)
            .appendingPathComponent("Brujula", isDirectory: true)
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try directory.setResourceValues(values)
        return directory
    }

    static func write(_ data: Data, to url: URL) throws {
        #if os(iOS)
        try data.write(to: url, options: [.atomic, .completeFileProtection])
        #else
        try data.write(to: url, options: .atomic)
        #endif
    }

    static func read(_ url: URL, limit: Int = ReflectionState.maximumBytes) throws -> Data {
        let file = try FileHandle(forReadingFrom: url)
        defer { try? file.close() }
        var data = Data()
        while let chunk = try file.read(upToCount: min(65536, limit - data.count + 1)), !chunk.isEmpty {
            data.append(chunk)
            guard data.count <= limit else { throw ReflectionError.tooLarge }
        }
        return data
    }
}

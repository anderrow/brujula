import CryptoKit
import Foundation

struct BackupFolder: Codable {
    let id: UUID
    let name: String
    var bookmark: Data
    var files: [String] = []
    var last: Date?
    var digest: Data?

    static func settingsURL() throws -> URL {
        try LocalFiles.directory().appendingPathComponent("backup-folder.json")
    }

    init(_ url: URL) throws {
        let granted = url.startAccessingSecurityScopedResource()
        defer { if granted { url.stopAccessingSecurityScopedResource() } }
        id = UUID()
        name = url.lastPathComponent
        bookmark = try url.bookmarkData(options: .minimalBookmark, includingResourceValuesForKeys: nil, relativeTo: nil)
    }

    func save() throws { try LocalFiles.write(JSONEncoder().encode(self), to: Self.settingsURL()) }

    mutating func access(_ action: (URL) throws -> Void) throws {
        var stale = false
        let folder = try URL(resolvingBookmarkData: bookmark, options: .withoutUI,
                             relativeTo: nil, bookmarkDataIsStale: &stale)
        let granted = folder.startAccessingSecurityScopedResource()
        defer { if granted { folder.stopAccessingSecurityScopedResource() } }
        try Task.checkCancellation()
        if stale { bookmark = try folder.bookmarkData(options: .minimalBookmark, includingResourceValuesForKeys: nil, relativeTo: nil) }
        try action(folder)
    }

    private static func coordinate(_ file: URL, deleting: Bool = false, action: (URL) throws -> Void) throws {
        var error: NSError?
        var outcome: Result<Void, Error>?
        NSFileCoordinator().coordinate(writingItemAt: file, options: deleting ? .forDeleting : [], error: &error) { url in
            outcome = Result {
                try Task.checkCancellation()
                try action(url)
            }
        }
        if let error { throw error }
        guard let outcome else { throw CocoaError(.fileWriteUnknown) }
        try outcome.get()
    }

    mutating func write(_ data: Data, key: Data, force: Bool) throws {
        let hash = Data(SHA256.hash(data: data))
        guard force || digest != hash else { return }
        let content = try PrivateBackup.seal(data, key: key)
        let stamp = Int(Date.now.timeIntervalSince1970 * 1000)
        let filename = "brujula-\(id.uuidString)-\(stamp)-\(UUID().uuidString.prefix(8)).json"
        try access { folder in
            try Self.coordinate(folder.appendingPathComponent(filename)) { url in
                try content.write(to: url, options: .withoutOverwriting)
                do {
                    guard try LocalFiles.read(url, limit: PrivateBackup.maximumFileBytes) == content else {
                        throw CocoaError(.fileWriteUnknown)
                    }
                } catch {
                    // Discard only the unverified file created by this write.
                    try? FileManager.default.removeItem(at: url)
                    throw error
                }
            }
        }
        files.insert(filename, at: 0)
        digest = hash
        last = Date()
    }

    mutating func rotate() throws {
        guard files.count > 3 else { return }
        let prefix = "brujula-\(id.uuidString)-"
        let old = files.dropFirst(3)
        var keep = Array(files.prefix(3))
        try access { folder in
            for name in old where name.hasPrefix(prefix) && !name.contains("/") {
                try Task.checkCancellation()
                do {
                    try Self.coordinate(folder.appendingPathComponent(name), deleting: true) { url in
                        try FileManager.default.removeItem(at: url)
                    }
                } catch CocoaError.fileNoSuchFile { continue }
                catch { keep.append(name) }
            }
        }
        files = keep
    }
}

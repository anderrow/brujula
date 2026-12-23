import CryptoKit
import Security
import SwiftUI
import UniformTypeIdentifiers

private enum BackupKey {
    private static let query: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: "app.brujula.life.ios.backups",
        kSecAttrAccount as String: "folder"
    ]

    static func store(_ key: Data) throws {
        remove()
        var item = query
        item[kSecValueData as String] = key
        item[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        guard SecItemAdd(item as CFDictionary, nil) == errSecSuccess else { throw ReflectionError.invalidBackup }
    }

    static func read() throws -> Data {
        var request = query
        request[kSecReturnData as String] = true
        var item: CFTypeRef?
        guard SecItemCopyMatching(request as CFDictionary, &item) == errSecSuccess,
              let data = item as? Data, data.count == 32 else { throw ReflectionError.invalidBackup }
        return data
    }

    static func remove() { SecItemDelete(query as CFDictionary) }
}

private struct BackupFolder: Codable {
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

    mutating func write(_ data: Data, force: Bool) throws {
        let hash = Data(SHA256.hash(data: data))
        guard force || digest != hash else { return }
        let content = try PrivateBackup.seal(data, key: BackupKey.read())
        let stamp = Int(Date.now.timeIntervalSince1970 * 1000)
        let filename = "brujula-\(id.uuidString)-\(stamp)-\(UUID().uuidString.prefix(8)).json"
        try access { folder in
            try Self.coordinate(folder.appendingPathComponent(filename)) { url in
                try content.write(to: url, options: .withoutOverwriting)
                guard try LocalFiles.read(url, limit: PrivateBackup.maximumFileBytes) == content else {
                    throw CocoaError(.fileWriteUnknown)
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

@MainActor
final class AutomaticBackups: ObservableObject {
    @Published private var folder: BackupFolder?
    @Published private(set) var busy = false
    @Published private(set) var failed = false
    private var debounce: Task<Void, Never>?
    private var work: Task<BackupFolder, Error>?
    private var pending: Data?

    var enabled: Bool { folder != nil }
    var name: String? { folder?.name }
    var last: Date? { folder?.last }
    var cleanupFailed: Bool { (folder?.files.count ?? 0) > 3 }

    init() {
        do {
            let url = try BackupFolder.settingsURL()
            if FileManager.default.fileExists(atPath: url.path) {
                folder = try JSONDecoder().decode(BackupFolder.self, from: LocalFiles.read(url))
            }
        } catch { failed = true }
    }

    func enable(_ url: URL, key: Data, data: Data) throws {
        let next = try BackupFolder(url)
        try BackupKey.store(key)
        do { try next.save() }
        catch { BackupKey.remove(); throw error }
        folder = next
        update(data, force: true)
    }

    func disable() {
        debounce?.cancel()
        work?.cancel()
        folder = nil
        pending = nil
        failed = false
        busy = false
        BackupKey.remove()
        do { try FileManager.default.removeItem(at: BackupFolder.settingsURL()) }
        catch CocoaError.fileNoSuchFile { }
        catch { failed = true }
    }

    func encrypt(_ data: Data) throws -> Data {
        try PrivateBackup.seal(data, key: BackupKey.read())
    }

    func schedule(_ data: Data) {
        guard enabled else { return }
        pending = data
        debounce?.cancel()
        debounce = Task { [weak self] in
            do { try await Task.sleep(nanoseconds: 2_500_000_000) } catch { return }
            self?.flush()
        }
    }

    func flush() {
        if let pending, !busy { update(pending) }
    }

    func update(_ data: Data, force: Bool = false) {
        guard let folder else { return }
        if busy { pending = data; return }
        debounce?.cancel()
        pending = nil
        busy = true
        let write = Task.detached(priority: .utility) {
            var next = folder
            try next.write(data, force: force)
            return next
        }
        work = write
        Task {
            defer {
                if self.folder?.id == folder.id {
                    busy = false
                    work = nil
                    if let pending { schedule(pending) }
                }
            }
            do {
                let next = try await write.value
                guard self.folder?.id == folder.id else { return }
                try next.save()
                self.folder = next
                failed = false
                if next.files.count > 3 {
                    let rotation = Task.detached(priority: .utility) {
                        var result = next
                        try result.rotate()
                        return result
                    }
                    work = rotation
                    let result = try await rotation.value
                    guard self.folder?.id == folder.id else { return }
                    try result.save()
                    self.folder = result
                }
            } catch {
                if self.folder?.id == folder.id { failed = true }
            }
        }
    }
}

struct BackupSettings: View {
    @EnvironmentObject private var store: ReflectionStore
    @EnvironmentObject private var backups: AutomaticBackups
    @State private var stopping = false
    @State private var exportFailed = false
    let export: (Data) -> Void
    let restore: () -> Void

    var body: some View {
        Section("Backups") {
            if store.ready {
                if backups.enabled {
                    Label("Automatic backups", systemImage: "lock.shield")
                    if let name = backups.name { Text(verbatim: name).foregroundStyle(Palette.muted) }
                    if let last = backups.last {
                        VStack(alignment: .leading, spacing: 4) {
                            Text("Last backup in the folder")
                            Text(last, format: .dateTime.day().month().year().hour().minute())
                        }.font(.footnote)
                    }
                    if backups.busy { ProgressView(localized("Saving backup…")) }
                    if backups.failed {
                        Text("Couldn’t update the backup. Check folder access or save a manual backup.").foregroundStyle(.red)
                    }
                    if backups.cleanupFailed {
                        Text("Some older versions couldn’t be removed. Check folder permissions.").foregroundStyle(.red)
                    }
                    Button("Back up now") {
                        do { backups.update(try store.state.encoded(), force: true) }
                        catch { exportFailed = true }
                    }.disabled(backups.busy)
                    Button("Turn off automatic backups", role: .destructive) { stopping = true }
                        .alert(localized("Turn off automatic backups?"), isPresented: $stopping) {
                            Button("Turn off automatic backups", role: .destructive) { backups.disable() }
                            Button("Cancel", role: .cancel) {}
                        } message: {
                            Text("Brújula will forget the folder and key on this device. Existing files will stay in the folder. Keep your key to open them.")
                        }
                } else {
                    NavigationLink {
                        BackupSetup(automatic: true, export: export)
                    } label: { Label("Set up automatic backups", systemImage: "folder.badge.plus") }
                    .accessibilityIdentifier("backup-setup")
                }
                if backups.enabled && !backups.failed {
                    Button("Save encrypted backup") {
                        do { export(try backups.encrypt(store.state.encoded())) }
                        catch { exportFailed = true }
                    }
                    Text("Manual backups use the same recovery key.").font(.footnote)
                } else {
                    NavigationLink {
                        BackupSetup(automatic: false, export: export)
                    } label: { Label("Save encrypted backup", systemImage: "lock.doc") }
                }
            } else {
                Text("The recovery file is unencrypted. Store it somewhere private.").font(.footnote)
                Button("Export preserved data (recovery copy)") {
                    do { export(try store.originalData()) }
                    catch { exportFailed = true }
                }
            }
            Button("Restore backup", action: restore).accessibilityIdentifier("backup-restore")
            Text("Includes your wheel, notes and history. You can also restore older Brújula backups.")
                .font(.footnote).foregroundStyle(.secondary)
        }
        .alert(localized("Could not export the backup. Try a different location."), isPresented: $exportFailed) {
            Button("OK") {}
        }
    }
}

private struct BackupSetup: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var store: ReflectionStore
    @EnvironmentObject private var backups: AutomaticBackups
    @State private var key = PrivateBackup.generateKey()
    @State private var acknowledged = false
    @State private var copied = false
    @State private var choose = false
    @State private var failed = false
    let automatic: Bool
    let export: (Data) -> Void

    var body: some View {
        Form {
            Section {
                if automatic {
                    Text("Choose a local or synced folder. Brújula will save the first backup now and keep the latest three from this device as you make changes. Your provider handles syncing.")
                } else {
                    Text("This key opens only the backup you’re about to save.")
                }
            }
            Section("Recovery key") {
                Text(verbatim: PrivateBackup.displayKey(key))
                    .font(.system(.body, design: .monospaced))
                    .textSelection(.enabled).privacySensitive()
                Button(copied ? localized("Key copied") : localized("Copy key")) {
                    UIPasteboard.general.setItems([[UTType.utf8PlainText.identifier: PrivateBackup.displayKey(key)]],
                        options: [.localOnly: true, .expirationDate: Date().addingTimeInterval(120)])
                    copied = true
                }
                Text("Save it separately, for example in your password manager. It’s only shown now. If you lose your device and this key, no one can recover your data.")
                    .font(.footnote).foregroundStyle(Palette.muted)
            }
            Section {
                Toggle("I’ve saved the key somewhere safe", isOn: $acknowledged)
                Button(automatic ? localized("Choose a folder") : localized("Save encrypted backup")) {
                    if automatic { choose = true }
                    else {
                        do { export(try PrivateBackup.seal(store.state.encoded(), key: key)) }
                        catch { failed = true }
                    }
                }.disabled(!acknowledged)
            }
            if failed { Text("Could not export the backup. Try a different location.").foregroundStyle(.red) }
        }
        .navigationTitle(localized("Save your recovery key"))
        .navigationBarTitleDisplayMode(.inline)
        .fileImporter(isPresented: $choose, allowedContentTypes: [.folder]) { result in
            do {
                let url = try result.get()
                try backups.enable(url, key: key, data: store.state.encoded())
                dismiss()
            } catch CocoaError.userCancelled { }
            catch { failed = true }
        }
    }
}

struct UnlockBackup: View {
    @Environment(\.dismiss) private var dismiss
    @State private var recovery = ""
    @State private var failed = false
    let file: PrivateBackup
    let opened: (ReflectionState) -> Void

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    Text("Enter the key you saved when you created this backup. You can review the import before replacing your data.")
                    SecureField(localized("Recovery key"), text: $recovery)
                        .textInputAutocapitalization(.never).autocorrectionDisabled().privacySensitive()
                    if failed {
                        Text("Couldn’t open the backup. Check your key and the file. Your data is unchanged.")
                            .foregroundStyle(.red)
                    }
                    Button("Unlock encrypted backup") {
                        do { opened(try file.restore(key: recovery)) }
                        catch { failed = true }
                    }.disabled(recovery.isEmpty)
                }
            }
            .navigationTitle(localized("Unlock encrypted backup"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } } }
        }
    }
}

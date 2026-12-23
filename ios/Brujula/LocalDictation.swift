import AVFoundation
import Speech
import SwiftUI

@MainActor
final class LocalDictation: ObservableObject {
    enum Phase { case idle, preparing, listening, finishing, unavailable, denied, empty }
    @Published private(set) var phase: Phase = .idle

    private var generation = 0
    private var engine: AVAudioEngine?
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var recognition: SFSpeechRecognitionTask?
    private var timeout: Task<Void, Never>?

    var active: Bool { phase == .preparing || phase == .listening || phase == .finishing }

    var message: String? {
        switch phase {
        case .idle: return nil
        case .preparing: return localized("Preparing on-device dictation…")
        case .listening: return localized("Listening on this device…")
        case .finishing: return localized("Finishing transcription…")
        case .denied: return localized("Allow microphone and speech recognition access in Settings, or tap the microphone on your keyboard. Your keyboard may use the internet.")
        case .unavailable: return localized("On-device dictation is unavailable. Tap the microphone on your keyboard to dictate. Your keyboard may use the internet.")
        case .empty: return localized("No speech detected. Try again.")
        }
    }

    func start(_ insert: @escaping (String) -> Void) {
        cancel()
        let id = generation
        let code = AppLanguage.load().code
        let preferred = Locale.preferredLanguages.first { $0.hasPrefix(code + "-") }
        let fallback = ["es": "es-ES", "en": "en-US"]
        let locale = Locale(identifier: preferred ?? fallback[code] ?? code)
        guard let recognizer = SFSpeechRecognizer(locale: locale),
              recognizer.supportsOnDeviceRecognition, recognizer.isAvailable else {
            phase = .unavailable
            return
        }
        phase = .preparing
        SFSpeechRecognizer.requestAuthorization { [weak self] authorization in
            Task { @MainActor in
                guard let self, self.generation == id else { return }
                guard authorization == .authorized else { self.phase = .denied; return }
                AVAudioSession.sharedInstance().requestRecordPermission { [weak self] allowed in
                    Task { @MainActor in
                        guard let self, self.generation == id else { return }
                        guard allowed else { self.phase = .denied; return }
                        self.listen(using: recognizer, id: id, insert: insert)
                    }
                }
            }
        }
    }

    private func listen(using recognizer: SFSpeechRecognizer, id: Int, insert: @escaping (String) -> Void) {
        guard recognizer.supportsOnDeviceRecognition, recognizer.isAvailable,
              UIApplication.shared.applicationState == .active else { phase = .unavailable; return }
        let audio = AVAudioSession.sharedInstance()
        do {
            try audio.setCategory(.record, mode: .measurement)
            try audio.setActive(true)
            let engine = AVAudioEngine()
            let input = engine.inputNode
            let format = input.outputFormat(forBus: 0)
            guard format.sampleRate > 0, format.channelCount > 0 else {
                try? audio.setActive(false, options: .notifyOthersOnDeactivation)
                phase = .unavailable
                return
            }
            let request = SFSpeechAudioBufferRecognitionRequest()
            request.requiresOnDeviceRecognition = true
            request.shouldReportPartialResults = false
            input.installTap(onBus: 0, bufferSize: 1024, format: format) { buffer, _ in
                request.append(buffer)
            }
            self.engine = engine
            self.request = request
            recognition = recognizer.recognitionTask(with: request) { [weak self] result, error in
                guard result?.isFinal == true || error != nil else { return }
                let words = result?.bestTranscription.formattedString.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
                Task { @MainActor in
                    guard let self, self.generation == id else { return }
                    self.cancel()
                    if words.isEmpty { self.phase = .empty }
                    else { insert(words) }
                }
            }
            engine.prepare()
            try engine.start()
            phase = .listening
            timeout = Task { [weak self] in
                try? await Task.sleep(nanoseconds: 55_000_000_000)
                if !Task.isCancelled { self?.stop() }
            }
        } catch {
            cancel()
            phase = .unavailable
        }
    }

    func stop() {
        guard phase == .listening else { cancel(); return }
        phase = .finishing
        stopAudio()
        timeout?.cancel()
        timeout = Task { [weak self] in
            try? await Task.sleep(nanoseconds: 8_000_000_000)
            guard !Task.isCancelled, let self else { return }
            self.cancel()
            self.phase = .empty
        }
    }

    func cancel() {
        generation += 1
        timeout?.cancel()
        timeout = nil
        stopAudio()
        recognition?.cancel()
        recognition = nil
        phase = .idle
    }

    private func stopAudio() {
        guard let engine else { return }
        engine.stop()
        engine.inputNode.removeTap(onBus: 0)
        self.engine = nil
        request?.endAudio()
        request = nil
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }
}

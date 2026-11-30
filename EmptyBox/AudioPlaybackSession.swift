import AVFoundation

/// Only explicit playback commands configure the session; progress updates never do.
enum AudioPlaybackSession {
    static func activate() throws {
        let session = AVAudioSession.sharedInstance()
        let options: AVAudioSession.CategoryOptions = [.mixWithOthers]
        if session.category != .playback || session.mode != .default || session.categoryOptions != options {
            try session.setCategory(.playback, mode: .default, options: options)
        }
        try session.setActive(true)
    }
}

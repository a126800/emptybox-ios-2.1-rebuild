import UIKit
import WebKit
import AVFoundation

final class WebViewController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, AVSpeechSynthesizerDelegate {
    private(set) var webView: WKWebView!
    private let speech = AVSpeechSynthesizer()
    private var audio: AVAudioPlayer?
    private var audioTask: URLSessionDataTask?
    private var voiceGeneration = 0
    private var didLoadPage = false
    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 11/255, green: 9/255, blue: 18/255, alpha: 1)
        speech.delegate = self
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.mediaTypesRequiringUserActionForPlayback = []
        let controller = WKUserContentController()
        controller.add(self, name: "emptybox")
        if let url = Bundle.main.url(forResource: "ios-bridge", withExtension: "js"), let source = try? String(contentsOf: url, encoding: .utf8) {
            controller.addUserScript(WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        config.userContentController = controller
        webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self; webView.uiDelegate = self
        webView.isOpaque = false; webView.backgroundColor = view.backgroundColor
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.bounces = false
        webView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(webView)
        NSLayoutConstraint.activate([webView.topAnchor.constraint(equalTo: view.topAnchor), webView.bottomAnchor.constraint(equalTo: view.bottomAnchor), webView.leadingAnchor.constraint(equalTo: view.leadingAnchor), webView.trailingAnchor.constraint(equalTo: view.trailingAnchor)])
        NotificationCenter.default.addObserver(self, selector: #selector(resumed), name: UIApplication.didBecomeActiveNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(backgrounded), name: UIApplication.willResignActiveNotification, object: nil)
        loadPage()
    }

    private func loadPage() {
        guard let root = Bundle.main.resourceURL?.appendingPathComponent("Web", isDirectory: true), FileManager.default.fileExists(atPath: root.appendingPathComponent("index.html").path) else {
            showError("安装包中缺少 Web/index.html"); return
        }
        webView.loadFileURL(root.appendingPathComponent("index.html"), allowingReadAccessTo: root)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        didLoadPage = true
        resumed()
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { didLoadPage = false; loadPage() }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { showError(error.localizedDescription) }

    private func showError(_ text: String) {
        let alert = UIAlertController(title: "空盒子加载失败", message: text, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "重试", style: .default) { _ in self.loadPage() })
        present(alert, animated: true)
    }

    @objc private func backgrounded() { webView?.evaluateJavaScript("window.IOSBridge && window.IOSBridge.flush()") }
    @objc private func resumed() {
        guard didLoadPage else { return }
        NotificationService.authorization { allowed in
            let snapshot: [String: Any] = ["notifications": allowed, "pending": ProactiveService.shared.takePending()]
            self.javascript(function: "window.__iosResume", value: snapshot)
        }
    }
    func resumeFromNotification() { resumed() }

    private func javascript(function: String, value: Any) {
        guard let data = try? JSONSerialization.data(withJSONObject: value, options: [.fragmentsAllowed]), let json = String(data: data, encoding: .utf8) else { return }
        DispatchQueue.main.async { self.webView?.evaluateJavaScript("\(function) && \(function)(\(json))", completionHandler: nil) }
    }
    private func reply(_ id: String, result: Any = NSNull(), error: String? = nil) {
        javascript(function: "window.__iosReply", value: ["id": id, "value": result, "error": error as Any? ?? NSNull()])
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.isFileURL == true,
              let body = message.body as? [String: Any], let id = body["id"] as? String, let action = body["action"] as? String else { return }
        let args = body["args"] as? [String: Any] ?? [:]
        switch action {
        case "http":
            HTTPClient.post(url: args["url"] as? String ?? "", headers: args["headers"] as? [String: String] ?? [:], body: args["body"] as? String ?? "{}") { result in
                switch result {
                case .success(let value): self.reply(id, result: value)
                case .failure(let error): self.reply(id, error: error.localizedDescription)
                }
            }
        case "notifications.request":
            NotificationService.request { allowed, error in self.reply(id, result: allowed, error: error); self.resumed() }
        case "notifications.test":
            NotificationService.authorization { allowed in
                guard allowed else { self.reply(id, error: "请先开启通知权限"); return }
                NotificationService.test { error in self.reply(id, result: error == nil, error: error) }
            }
        case "context": ProactiveService.shared.sync(args["json"] as? String ?? "{}"); reply(id, result: true)
        case "proactive": ProactiveService.shared.setEnabled(args["enabled"] as? Bool ?? true); reply(id, result: true)
        case "clipboard": UIPasteboard.general.string = args["text"] as? String ?? ""; reply(id, result: true)
        case "open": openURL(args["url"] as? String ?? "", id: id)
        case "speak": speak(args); reply(id, result: true)
        case "stop": stopVoice(); reply(id, result: true)
        case "settings":
            if let url = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(url) }
            reply(id, result: true)
        default: reply(id, error: "未实现的原生方法：" + action)
        }
    }

    private func openURL(_ raw: String, id: String) {
        guard let url = URL(string: raw), ["http", "https", "snssdk1128"].contains(url.scheme?.lowercased() ?? "") else { reply(id, error: "链接格式不支持"); return }
        UIApplication.shared.open(url, options: [:]) { opened in
            if !opened, url.scheme == "snssdk1128", let parts = URLComponents(url: url, resolvingAgainstBaseURL: false), let keyword = parts.queryItems?.first(where: { $0.name == "keyword" })?.value, let fallback = URL(string: "https://www.douyin.com/search/" + (keyword.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? "")) {
                UIApplication.shared.open(fallback)
            }
            self.reply(id, result: opened)
        }
    }

    private func stopVoice() {
        voiceGeneration += 1; audioTask?.cancel(); audioTask = nil
        speech.stopSpeaking(at: .immediate); audio?.stop(); audio = nil
    }
    private func speak(_ args: [String: Any]) {
        stopVoice()
        let text = args["text"] as? String ?? ""
        guard !text.isEmpty else { return }
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .spokenAudio)
        try? AVAudioSession.sharedInstance().setActive(true)
        if args["mode"] as? String == "deepseek", let url = URL(string: args["url"] as? String ?? ""), ["http", "https"].contains(url.scheme ?? "") {
            let generation = voiceGeneration
            var request = URLRequest(url: url, timeoutInterval: 30); request.httpMethod = "POST"
            request.setValue("Bearer " + (args["key"] as? String ?? ""), forHTTPHeaderField: "Authorization")
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try? JSONSerialization.data(withJSONObject: ["input": text, "voice": args["voice"] as? String ?? "tide"])
            audioTask = URLSession.shared.dataTask(with: request) { data, response, error in
                DispatchQueue.main.async {
                    guard generation == self.voiceGeneration else { return }
                    if let data = data, let response = response as? HTTPURLResponse, (200...299).contains(response.statusCode), let player = try? AVAudioPlayer(data: data) {
                        self.audio = player; player.play()
                    } else { self.systemSpeak(text, args: args) }
                }
            }
            audioTask?.resume()
        } else { systemSpeak(text, args: args) }
    }
    private func systemSpeak(_ text: String, args: [String: Any]) {
        let utterance = AVSpeechUtterance(string: text)
        utterance.voice = AVSpeechSynthesisVoice(language: "zh-CN")
        utterance.pitchMultiplier = min(2, max(0.5, (args["pitch"] as? NSNumber)?.floatValue ?? 1))
        utterance.rate = min(0.65, max(0.25, ((args["rate"] as? NSNumber)?.floatValue ?? 1) * AVSpeechUtteranceDefaultSpeechRate))
        speech.speak(utterance)
    }
    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) { webView.evaluateJavaScript("window.__onSpeakEnd && window.__onSpeakEnd()") }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else { decisionHandler(.cancel); return }
        if url.isFileURL || url.absoluteString == "about:blank" { decisionHandler(.allow); return }
        decisionHandler(.cancel)
        if navigationAction.navigationType == .linkActivated { openURL(url.absoluteString, id: "navigation") }
    }
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = UIAlertController(title: "空盒子", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "好", style: .default) { _ in completionHandler() }); present(alert, animated: true)
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = UIAlertController(title: "空盒子", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "取消", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "确定", style: .destructive) { _ in completionHandler(true) }); present(alert, animated: true)
    }
}

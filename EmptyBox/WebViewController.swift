import UIKit
import WebKit
import AVFoundation
import UserNotifications

final class WebViewController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, AVSpeechSynthesizerDelegate, UIScrollViewDelegate {
    private(set) var webView: WKWebView!
    private let speech = AVSpeechSynthesizer()
    private var audio: AVAudioPlayer?
    private var audioTask: URLSessionDataTask?
    private var voiceGeneration = 0
    private var didLoadPage = false
    private var pendingNotification:[AnyHashable:Any]?
    private let companionRoute: String?
    private let usesEphemeralStore: Bool
    private var seedState: [String:Any]?
    private let seedSession=UUID().uuidString
    private var onCompanionClose: (([String:Any]?) -> Void)?
    private let recording = RecordingService()
    private let recognition = SpeechRecognitionService()
    private lazy var media:MediaPlaybackService={
        let service=MediaPlaybackService()
        service.control={[weak self]action in self?.javascript(function:"window.__iosMediaControl",value:action)}
        service.progress={[weak self]state in self?.javascript(function:"window.__iosNativeAudio",value:state)}
        return service
    }()
    private var landscapeAllowed = false
    private var statusHidden = false
    init(companionRoute: String? = nil, seed: [String:Any]? = nil, usesEphemeralStore:Bool = false, onClose: (([String:Any]?) -> Void)? = nil) {
        self.companionRoute=companionRoute;self.seedState=seed;self.usesEphemeralStore=usesEphemeralStore;self.onCompanionClose=onClose
        super.init(nibName:nil,bundle:nil)
    }
    required init?(coder:NSCoder){fatalError("Use programmatic initialization")}
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { landscapeAllowed ? .allButUpsideDown : .portrait }
    override var prefersStatusBarHidden: Bool { statusHidden }

    private var chatInputFocused = false
    private var keyboardScreenFrame = CGRect.zero
    private var keyboardTestCharacter: String? {
        let args = ProcessInfo.processInfo.arguments
        guard let i = args.firstIndex(of: "--ui-test-character"), args.indices.contains(i + 1), ["load", "zuo", "lin"].contains(args[i + 1]) else { return nil }
        return args[i + 1]
    }
    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 11/255, green: 9/255, blue: 18/255, alpha: 1)
        speech.delegate = self
        let config = WKWebViewConfiguration()
        config.websiteDataStore = keyboardTestCharacter == nil && !usesEphemeralStore ? .default() : .nonPersistent()
        config.mediaTypesRequiringUserActionForPlayback = []
        config.allowsInlineMediaPlayback = true
        let controller = WKUserContentController()
        controller.add(self, name: "emptybox")
        if companionRoute != nil {
            controller.addUserScript(WKUserScript(source:"window.__IOS_COMPANION_HOST__=true;",injectionTime:.atDocumentStart,forMainFrameOnly:true))
        }
        if keyboardTestCharacter != nil {
            let testSetup = "window.__EMPTYBOX_UI_TEST__=true;window.__LEGACY_MODE__=true;window.__LEGACY_PROFILE__={onboarded:true,names:{load:'测试',zuo:'测试',lin:'测试'},prefs:[],ai:false,route:'囚禁线'};"
            controller.addUserScript(WKUserScript(source: testSetup, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        if let url = Bundle.main.url(forResource: "ios-bridge", withExtension: "js"), let source = try? String(contentsOf: url, encoding: .utf8) {
            controller.addUserScript(WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        config.userContentController = controller
        if companionRoute != nil {
            if let seed=seedState,let data=try? JSONSerialization.data(withJSONObject:seed),let json=String(data:data,encoding:.utf8){
                controller.addUserScript(WKUserScript(source:"window.__legacySeed="+json+";window.__legacySeedSession='"+seedSession+"';",injectionTime:.atDocumentStart,forMainFrameOnly:true))
            }
            // The adapter is loaded synchronously by the bundled HTML, after
            // file origin and storage are available, before business scripts.
        }

        webView = WKWebView(frame: .zero, configuration: config)
        webView.accessibilityIdentifier = companionRoute == nil ? "emptybox.daily.web" : "emptybox.companion.web"
        webView.navigationDelegate = self; webView.uiDelegate = self
        webView.isOpaque = false; webView.backgroundColor = view.backgroundColor
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.bounces = false
        webView.scrollView.delegate = self
        webView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(webView)
        NSLayoutConstraint.activate([webView.topAnchor.constraint(equalTo: view.topAnchor), webView.bottomAnchor.constraint(equalTo: view.bottomAnchor), webView.leadingAnchor.constraint(equalTo: view.leadingAnchor), webView.trailingAnchor.constraint(equalTo: view.trailingAnchor)])
        NotificationCenter.default.addObserver(self, selector: #selector(resumed), name: UIApplication.didBecomeActiveNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(backgrounded), name: UIApplication.willResignActiveNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(keyboardChanged(_:)), name: UIResponder.keyboardWillChangeFrameNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(keyboardHidden(_:)), name: UIResponder.keyboardWillHideNotification, object: nil)
        loadPage()
    }

    private func loadPage() {
        guard let root = Bundle.main.resourceURL?.appendingPathComponent("Web", isDirectory: true), FileManager.default.fileExists(atPath: root.appendingPathComponent("index.html").path) else {
            showError("安装包中缺少 Web/index.html"); return
        }
        var page = URLComponents(url: root.appendingPathComponent("index.html"), resolvingAgainstBaseURL: false)!
        if let route=companionRoute {
            page=URLComponents(url:root.appendingPathComponent("Companion/index.html"),resolvingAgainstBaseURL:false)!
            page.fragment=route
        }
        if let cid = keyboardTestCharacter,companionRoute == nil { page.fragment = "shot=" + cid }

        webView.loadFileURL(page.url!, allowingReadAccessTo: root)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        didLoadPage = true
        publishKeyboardGeometry()
        resumed()
        if let info=pendingNotification{pendingNotification=nil;resumeFromNotification(info)}
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        if didLoadPage { publishKeyboardGeometry() }
    }
    @objc private func keyboardChanged(_ notification: Notification) {
        keyboardScreenFrame = (notification.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? NSValue)?.cgRectValue ?? .zero
        publishKeyboardGeometry()
    }
    @objc private func keyboardHidden(_ notification: Notification) {
        keyboardScreenFrame = .zero
        publishKeyboardGeometry()
        webView?.scrollView.setContentOffset(.zero, animated: false)
    }
    private func publishKeyboardGeometry() {
        guard didLoadPage, webView != nil else { return }
        let frame = view.convert(keyboardScreenFrame, from: nil)
        let overlap = keyboardScreenFrame.isEmpty ? CGFloat.zero : view.bounds.intersection(frame).height
        javascript(function: "window.__iosKeyboard", value: ["layoutHeight": view.bounds.height, "layoutWidth": view.bounds.width, "height": overlap.isFinite ? max(0, overlap) : 0])
    }
    func scrollViewDidScroll(_ scrollView: UIScrollView) {
        // Prevent automatic root-page panning; nested HTML panels remain scrollable.
        if chatInputFocused && (abs(scrollView.contentOffset.y) > 0.5 || abs(scrollView.contentOffset.x) > 0.5) {
            scrollView.setContentOffset(.zero, animated: false)
        }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { didLoadPage = false; loadPage() }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { showError(error.localizedDescription) }

    private func showError(_ text: String) {
        let alert = UIAlertController(title: "空盒子加载失败", message: text, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "重试", style: .default) { _ in self.loadPage() })
        present(alert, animated: true)
    }

    @objc private func backgrounded() { recording.cancel();webView?.evaluateJavaScript("window.IOSCompanion ? window.IOSCompanion.flush() : (window.IOSBridge && window.IOSBridge.flush())") }
    @objc private func resumed() {
        guard didLoadPage else { return }
        if companionRoute != nil { webView.evaluateJavaScript("window.CompanionFeatures && window.CompanionFeatures.resume()",completionHandler:nil);return }
        NotificationService.authorization { allowed in
            let snapshot: [String: Any] = ["notifications": allowed, "pending": ProactiveService.shared.takePending()]
            self.javascript(function: "window.__iosResume", value: snapshot)
        }
    }
    func resumeFromNotification(_ info:[AnyHashable:Any]=[:]) {
        guard didLoadPage else{pendingNotification=info;return}
        resumed()
        guard let character=info["character"] as? String,["load","zj","lc"].contains(character) else{return}
        if let child=presentedViewController as? WebViewController,child.companionRoute != nil{
            child.webView.evaluateJavaScript("window.CompanionFeatures && window.CompanionFeatures.openChat('"+character+"')",completionHandler:nil)
        }else if presentedViewController == nil{
            webView.evaluateJavaScript("IOSBridge.request('companion.open',{route:'chat-"+character+"'}).catch(e=>IOSBridge.toast(e.message))",completionHandler:nil)
        }
    }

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
        case "local.reply":
            guard let parent=presentingViewController as? WebViewController else{reply(id,error:"原有离线引擎不可用，请返回日常后重试");return}
            let map=["load":"load","zj":"zuo","lc":"lin"]
            let cid=map[args["character"] as? String ?? "load"] ?? "load"
            let payload=[cid,args["text"] as? String ?? ""]
            guard let bytes=try? JSONSerialization.data(withJSONObject:payload),let json=String(data:bytes,encoding:.utf8) else{reply(id,error:"本地消息格式错误");return}
            parent.webView.evaluateJavaScript("((a)=>Engine.reply(a[0],a[1],{place:'home'}))("+json+")"){value,error in
                if let error=error{self.reply(id,error:error.localizedDescription)}else{self.reply(id,result:value ?? NSNull())}
            }
        case "http.request":
            HTTPClient.request(url:args["url"] as? String ?? "",method:args["method"] as? String ?? "GET",headers:args["headers"] as? [String:String] ?? [:],body:Data(base64Encoded:args["bodyBase64"] as? String ?? "")){result in
                switch result{case .success(let value):self.reply(id,result:value);case .failure(let error):self.reply(id,error:error.localizedDescription)}
            }
        case "companion.open":
            guard companionRoute == nil,presentedViewController == nil else{reply(id,error:"扩展页面已经打开");return}
            webView.evaluateJavaScript("IOSBridge.flush();JSON.parse(localStorage.getItem('emptybox.daily.v3')||'{}')"){value,error in
                guard error == nil else{self.reply(id,error:error?.localizedDescription);return}
                let child=WebViewController(companionRoute:args["route"] as? String ?? "home",seed:value as? [String:Any]){state in
                    UIApplication.shared.isIdleTimerDisabled=false
                    if let state=state { self.javascript(function:"window.__iosImportState",value:state) }
                }
                child.modalPresentationStyle = .fullScreen;self.present(child,animated:true);self.reply(id,result:true)
            }
        case "companion.close":
            guard companionRoute != nil else{reply(id,error:"当前不是扩展页面");return}
            recording.cancel();recognition.cancel();media.clear();UIApplication.shared.isIdleTimerDisabled=false
            let state=args["state"] as? [String:Any];reply(id,result:true)
            dismiss(animated:true){self.onCompanionClose?(state)}
        case "notifications.status": NotificationService.authorization{allowed in self.reply(id,result:allowed)}
        case "notifications.schedule": NotificationService.schedule(args["notifications"] as? [[String:Any]] ?? []){error in self.reply(id,result:error == nil,error:error)}
        case "notifications.cancel":
            let items=args["notifications"] as? [[String:Any]] ?? []
            UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers:items.compactMap{$0["id"]}.map{"emptybox.special."+String(describing:$0)})
            reply(id,result:true)
        case "companion.background": ProactiveService.shared.syncCompanion(args["config"] as? [String:Any] ?? [:]);reply(id,result:true)
        case "companion.pending": reply(id,result:ProactiveService.shared.takeCompanionPending())
        case "record.start": recording.start{ok,error in self.reply(id,result:ok,error:error)}
        case "record.stop": do{reply(id,result:try recording.stop())}catch{reply(id,error:error.localizedDescription)}
        case "record.cancel": recording.cancel();reply(id,result:true)
        case "speech.transcribe":
            guard let data=Data(base64Encoded:args["data"] as? String ?? ""),data.count>44,data.count<5_000_000 else{reply(id,error:"录音为空或超过识别大小限制");return}
            recognition.transcribe(data){text,error in self.reply(id,result:text,error:error)}
        case "backup.save", "document.share":
            guard let text=args["text"] as? String,text.utf8.count<30_000_000 else{reply(id,error:"备份为空或超过30MB");return}
            let proposed=args["name"] as? String ?? "EmptyBox.json"
            guard proposed == (proposed as NSString).lastPathComponent,proposed.hasSuffix(".json"),!proposed.contains("..") else{reply(id,error:"备份文件名无效");return}
            do{
                let backup=action == "backup.save"
                let base=backup ? FileManager.default.urls(for:.documentDirectory,in:.userDomainMask)[0].appendingPathComponent("Backups",isDirectory:true):FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString,isDirectory:true)
                try FileManager.default.createDirectory(at:base,withIntermediateDirectories:true)
                let file=base.appendingPathComponent(proposed)
                try Data(text.utf8).write(to:file,options:[.atomic,.completeFileProtectionUntilFirstUserAuthentication])
                if backup{reply(id,result:["saved":true,"name":proposed])}
                else{
                    let share=UIActivityViewController(activityItems:[file],applicationActivities:nil)
                    share.popoverPresentationController?.sourceView=view
                    share.completionWithItemsHandler={_,completed,_,error in
                        try? FileManager.default.removeItem(at:base)
                        self.reply(id,result:["shared":completed],error:error?.localizedDescription)
                    }
                    present(share,animated:true)
                }
            }catch{reply(id,error:error.localizedDescription)}
        case "media.state":do{try media.update(args);reply(id,result:true)}catch{reply(id,error:error.localizedDescription)}
        case "media.import":
            guard let data=Data(base64Encoded:args["data"] as? String ?? ""),data.count<=120_000_000 else{reply(id,error:"音频数据为空或超过120MB");return}
            do{reply(id,result:try media.loadMusic(data))}catch{reply(id,error:error.localizedDescription)}
        case "media.command":do{try media.command(args);reply(id,result:true)}catch{reply(id,error:error.localizedDescription)}
        case "audio.speaker":
            do{try AVAudioSession.sharedInstance().overrideOutputAudioPort((args["enabled"] as? Bool ?? true) ? .speaker : .none);reply(id,result:true)}catch{reply(id,error:error.localizedDescription)}
        case "idle": UIApplication.shared.isIdleTimerDisabled=args["active"] as? Bool ?? false;reply(id,result:true)
        case "statusbar":statusHidden=args["hidden"] as? Bool ?? false;setNeedsStatusBarAppearanceUpdate();reply(id,result:true)
        case "orientation":
            landscapeAllowed=args["landscape"] as? Bool ?? false
            setNeedsUpdateOfSupportedInterfaceOrientations()
            if let scene=view.window?.windowScene{scene.requestGeometryUpdate(.iOS(interfaceOrientations:landscapeAllowed ? .landscapeRight : .portrait)){error in
                self.javascript(function:"window.__iosOrientationError",value:error.localizedDescription)
            }}
            reply(id,result:true)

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
        case "keyboard.focus":
            chatInputFocused = args["focused"] as? Bool ?? false
            webView.scrollView.setContentOffset(.zero, animated: false)
            publishKeyboardGeometry()
            reply(id, result: true)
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
        guard let url = URL(string: raw), ["http", "https"].contains(url.scheme?.lowercased() ?? "") else { reply(id, error: "链接格式不支持"); return }
        UIApplication.shared.open(url, options: [:]) { opened in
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

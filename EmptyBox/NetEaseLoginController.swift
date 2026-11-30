import UIKit
import WebKit

/// Official login page: the app never collects phone numbers, passwords, SMS codes or cookie values.
final class NetEaseLoginController:UIViewController,WKNavigationDelegate {
    private let web=WKWebView(frame:.zero,configuration:WKWebViewConfiguration())
    private let status=UILabel()
    var completion:((Bool)->Void)?
    private var completed=false
    private var openedLogin=false
    override func viewDidLoad(){
        super.viewDidLoad();title="登录网易云音乐";view.backgroundColor = .systemBackground
        navigationItem.leftBarButtonItem=UIBarButtonItem(title:"取消",style:.plain,target:self,action:#selector(cancel))
        navigationItem.rightBarButtonItem=UIBarButtonItem(title:"完成并同步",style:.done,target:self,action:#selector(done))
        status.text="在网易云官方页面选择扫码或手机号登录。扫码需另一台设备；网页可用方式以网易云当前提供为准。完成后点右上角同步。";status.numberOfLines=0;status.font = .preferredFont(forTextStyle:.footnote);status.adjustsFontForContentSizeCategory=true
        navigationItem.backBarButtonItem=UIBarButtonItem(title:"返回",style:.plain,target:nil,action:nil)
        web.scrollView.refreshControl=UIRefreshControl();web.scrollView.refreshControl?.addTarget(self,action:#selector(reload),for:.valueChanged)
        let stack=UIStackView(arrangedSubviews:[status,web]);stack.axis = .vertical;stack.spacing=10;stack.translatesAutoresizingMaskIntoConstraints=false;view.addSubview(stack)
        NSLayoutConstraint.activate([stack.topAnchor.constraint(equalTo:view.safeAreaLayoutGuide.topAnchor,constant:8),stack.leadingAnchor.constraint(equalTo:view.leadingAnchor,constant:12),stack.trailingAnchor.constraint(equalTo:view.trailingAnchor,constant:-12),stack.bottomAnchor.constraint(equalTo:view.bottomAnchor)])
        web.navigationDelegate=self;web.customUserAgent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15"
        web.load(URLRequest(url:URL(string:"https://music.163.com/")!))
    }
    @objc private func cancel(){guard !completed else{return};completed=true;dismiss(animated:true){self.completion?(false)}}
    @objc private func reload(){openedLogin=false;web.reload()}
    @objc private func done(){
        navigationItem.rightBarButtonItem?.isEnabled=false;status.text="正在检查网易云登录状态…"
        NetEaseMusicService.shared.account{result in
            self.navigationItem.rightBarButtonItem?.isEnabled=true
            switch result{
            case .success:
                guard !self.completed else{return};self.completed=true;self.dismiss(animated:true){self.completion?(true)}
            case .failure(let error):self.status.text=error.localizedDescription+"。请在网页完成后再试。"
            }
        }
    }
    func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!){
        webView.scrollView.refreshControl?.endRefreshing()
        guard !openedLogin else{return};openedLogin=true
        // Open the official login control when the website exposes it; authentication remains entirely on its own page.
        webView.evaluateJavaScript("(()=>{const a=[...document.querySelectorAll('a,button')].find(n=>n.textContent.trim()==='登录');if(a)a.click();})()",completionHandler:nil)
    }
    func webView(_ webView:WKWebView,didFailProvisionalNavigation navigation:WKNavigation!,withError error:Error){webView.scrollView.refreshControl?.endRefreshing();status.text="网易云页面加载失败："+error.localizedDescription+"。下拉或重新打开后重试。"}
    func webView(_ webView:WKWebView,decidePolicyFor navigationAction:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void){
        guard let url=navigationAction.request.url else{decisionHandler(.cancel);return}
        decisionHandler(["https","http","about"].contains(url.scheme ?? "") ? .allow:.cancel)
    }
}

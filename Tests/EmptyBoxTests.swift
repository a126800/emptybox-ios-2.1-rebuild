import XCTest
import WebKit
@testable import EmptyBox

final class EmptyBoxTests: XCTestCase {
    func testBundledOriginalAssets() throws {
        let root = try XCTUnwrap(Bundle.main.resourceURL?.appendingPathComponent("Web"))
        XCTAssertTrue(FileManager.default.fileExists(atPath: root.appendingPathComponent("index.html").path))
        XCTAssertTrue(FileManager.default.fileExists(atPath: root.appendingPathComponent("js/engine.js").path))
        let files = try FileManager.default.subpathsOfDirectory(atPath: root.path)
        XCTAssertEqual(files.filter { $0.hasSuffix(".webp") }.count, 320)
        XCTAssertNotNil(Bundle.main.url(forResource: "ios-bridge", withExtension: "js"))
    }

    @MainActor func testWKWebViewBootsOriginalApplication() throws {
        let controller = WebViewController(); controller.loadViewIfNeeded()
        let done = expectation(description: "Original scripts boot in WKWebView")
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) {
            controller.webView.evaluateJavaScript("({title:document.title,characters:Object.keys(window.CHARACTERS||{}),engine:typeof Engine,store:typeof Store,bridge:typeof window.NativeHttp?.post,error:window.__lastError||'',screen:document.querySelector('.screen.active')?.id})") { value, error in
                XCTAssertNil(error)
                let result = value as? [String: Any]
                XCTAssertEqual(result?["title"] as? String, "空盒子 · 日常")
                XCTAssertEqual(Set(result?["characters"] as? [String] ?? []), Set(["load", "zuo", "lin"]))
                XCTAssertEqual(result?["engine"] as? String, "object")
                XCTAssertEqual(result?["store"] as? String, "object")
                XCTAssertEqual(result?["bridge"] as? String, "function")
                XCTAssertEqual(result?["error"] as? String, "")
                XCTAssertNotNil(result?["screen"] as? String)
                done.fulfill()
            }
        }
        wait(for: [done], timeout: 25)
    }

    func testInvalidHTTPAddressIsRejectedWithoutNetwork() {
        let done = expectation(description: "Invalid URL rejected")
        HTTPClient.post(url: "file:///etc/passwd", headers: [:], body: "{}") { result in
            if case .success = result { XCTFail("Invalid protocol accepted") }; done.fulfill()
        }
        wait(for: [done], timeout: 2)
    }
}

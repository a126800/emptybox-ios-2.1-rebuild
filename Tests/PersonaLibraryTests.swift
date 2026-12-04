import XCTest
import WebKit
@testable import EmptyBox

final class PersonaLibraryTests: XCTestCase {
    func testExportOnlyContainsPersonaAndRejectsInvalidFiles() throws {
        let value: [String: Any] = ["format": "emptybox.persona", "version": 1, "apiKey": "private-fixture", "memories": ["private memory"], "persona": ["title": "测试人设", "content": "温柔、简洁。", "characters": ["load", "zuo", "lin"], "key": "private-fixture", "cover": ""]]
        let raw = String(data: try JSONSerialization.data(withJSONObject: value), encoding: .utf8)!
        let data = try PersonaExport.data(from: raw)
        let text = String(data: data, encoding: .utf8)!
        XCTAssertFalse(text.contains("private-fixture")); XCTAssertFalse(text.contains("private memory"))
        let json = try XCTUnwrap(JSONSerialization.jsonObject(with: data) as? [String: Any])
        XCTAssertEqual(Set(json.keys), Set(["format", "version", "persona"]))
        for invalid in ["null", "{}", "not-json", raw.replacingOccurrences(of: "emptybox.persona", with: "wrong-format")] {
            XCTAssertThrowsError(try PersonaExport.data(from: invalid))
        }
    }

    @MainActor func testRealWKWebViewPersonaApplicationNeverWritesMemoryOrChat() async throws {
        let controller = WebViewController(ephemeral: true); controller.loadViewIfNeeded()
        var ready = false
        for _ in 0..<90 {
            if (try? await controller.webView.evaluateJavaScript("typeof window.PersonaLibrary==='object'&&typeof Store==='object'&&typeof window.PersonaSquare==='object'")) as? Bool == true { ready = true; break }
            try await Task.sleep(nanoseconds: 150_000_000)
        }
        XCTAssertTrue(ready); guard ready else { return }
        let presetValue = try await controller.webView.evaluateJavaScript("PERSONA_PRESETS.map(p=>({id:p.id,content:p.content,characters:p.characters,cover:p.cover.startsWith('data:image/jpeg;base64,')}))")
        let presets = try XCTUnwrap(presetValue as? [[String: Any]])
        XCTAssertEqual(presets.count, 3)
        for (id, role) in [("load-otome-meta-v1", "load"), ("zuo-rock-v1", "zuo"), ("lin-artist-v1", "lin")] {
            let preset = try XCTUnwrap(presets.first { $0["id"] as? String == id })
            let file = try XCTUnwrap(Bundle.main.resourceURL?.appendingPathComponent("Web/data/personas/\(id).txt"))
            let original = try String(contentsOf: file, encoding: .utf8).trimmingCharacters(in: .whitespacesAndNewlines)
            XCTAssertEqual(preset["content"] as? String, original)
            XCTAssertEqual(preset["characters"] as? [String], [role])
            XCTAssertEqual(preset["cover"] as? Bool, true)
        }
        _ = try await controller.webView.evaluateJavaScript("PersonaSquare.open();void 0;")
        let squareOpen = try await controller.webView.evaluateJavaScript("document.getElementById('persona-square').open") as? Bool
        XCTAssertEqual(squareOpen, true)
        let editorScript = #"""
        (function(){
        document.getElementById('ps-new').click();
        document.getElementById('ps-name').value='原生编辑验证';
        const personaText='姓名：原生粘贴验证\n性格：安静温柔\n保留换行。';
        const input=document.getElementById('ps-content');
        const paste=new Event('paste',{bubbles:true,cancelable:true});
        Object.defineProperty(paste,'clipboardData',{value:{getData:type=>type==='text/plain'?personaText:''}});
        input.dispatchEvent(paste);
        window.__nativePersonaEditor={value:input.value,count:document.getElementById('ps-content-count').textContent,footer:document.getElementById('ps-save').form.id};
        document.getElementById('ps-save').click();
        const saved=PersonaLibrary.read().items.find(card=>card.title==='原生编辑验证');
        window.__nativePersonaEditor.saved=!!saved&&saved.content===personaText;
        window.__nativePersonaEditor.notApplied=['load','zuo','lin'].every(cid=>PersonaLibrary.current(cid)===null);
        PersonaLibrary.remove(saved.id);
        return __nativePersonaEditor;
        })();
        """#
        let editor = try await controller.webView.evaluateJavaScript(editorScript) as? [String: Any]
        XCTAssertEqual(editor?["value"] as? String, "姓名：原生粘贴验证\n性格：安静温柔\n保留换行。")
        XCTAssertEqual(editor?["footer"] as? String, "ps-form")
        XCTAssertEqual(editor?["saved"] as? Bool, true)
        XCTAssertEqual(editor?["notApplied"] as? Bool, true)
        _ = try await controller.webView.evaluateJavaScript("PersonaSquare.close();void 0;")
        let setup = #"""
        Store.state.memories={load:[{t:'原有真实记忆',ts:1}],zuo:[],lin:[]};Store.state.chats={load:[{role:'user',text:'原聊天',ts:2}],zuo:[],lin:[]};IOSBridge.flush();
        window.__beforePersonaMemory=JSON.stringify(Store.state.memories);window.__beforePersonaChats=JSON.stringify(Store.state.chats);
        window.__personaCard=PersonaLibrary.save({title:'测试',description:'',content:'三角色共同人设标记',characters:['load','zuo','lin'],cover:''});PersonaLibrary.apply(__personaCard.id,['load','zuo','lin']);void 0;
        """#
        _ = try await controller.webView.evaluateJavaScript(setup)
        let result = try await controller.webView.evaluateJavaScript("({memory:JSON.stringify(Store.state.memories)===__beforePersonaMemory,chats:JSON.stringify(Store.state.chats)===__beforePersonaChats,roles:['load','zj','lc'].every(id=>PersonaLibrary.prompt(id).includes('共同人设标记')),stored:JSON.parse(localStorage.getItem('emptybox.daily.v3')).personaLibrary.active.load===__personaCard.id,exported:PersonaLibrary.exportCard(__personaCard.id)})") as? [String: Any]
        XCTAssertEqual(result?["memory"] as? Bool, true); XCTAssertEqual(result?["chats"] as? Bool, true)
        XCTAssertEqual(result?["roles"] as? Bool, true); XCTAssertEqual(result?["stored"] as? Bool, true)
        XCTAssertFalse((result?["exported"] as? String ?? "").contains("原有真实记忆"))
        _ = try await controller.webView.evaluateJavaScript("PersonaLibrary.remove(__personaCard.id);void 0;")
        let restored = try await controller.webView.evaluateJavaScript("['load','zj','lc'].every(id=>PersonaLibrary.current(id)===null)&&JSON.stringify(Store.state.memories)===__beforePersonaMemory&&JSON.stringify(Store.state.chats)===__beforePersonaChats") as? Bool
        XCTAssertEqual(restored, true)
    }
}

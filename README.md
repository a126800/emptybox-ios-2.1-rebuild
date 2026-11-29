# 空盒子日常 iOS · 2.3.0

基于用户提供APK的增量移植工程，UIKit + Swift + WKWebView，不是APK改后缀。原日常、陪伴6.7和本次L1.8.8的来源、移植代码与素材分别记录，原作品未被声明为本工程原创。

- 原功能与存档保留，Bundle ID不变
- 详情：analysis/l188/IMPLEMENTATION.md
- 功能差异：analysis/l188/feature-matrix.csv
- 静态证据：analysis/l188/apk-evidence.json
- 浏览器验收：analysis/l188/browser-tests/results.json
- 未完成的系统差异、真实服务和真机验证明确列出，不宣称100%复刻

## 构建

```bash
python3 tools/check_project.py
bash scripts/build-ipa.sh
bash scripts/test-ios.sh
```

Windows通过公开仓库GitHub Actions的macos-15构建，原生arm64，最低iOS16.0，ad-hoc签名供TrollStore处理安装，不使用常规开发者分发证书。IPA路径：dist/EmptyBox-2.3.0-iOS16-TrollStore.ipa。只有构建与测试成功才发布Release。

## 安装与数据

从对应Release下载IPA，通过TrollStore覆盖安装，不卸载旧版；先使用应用内备份导出。新增工具位于陪伴首页「聊天工具」或聊天「更多」。API Key仅由用户填写，分享备份排除凭据。通知、录音和语音识别都通过系统权限提示。

实际安装与iOS16.6真机尚未测试，模拟器测试不等于真机验证。现有目标为此前确认的iPhone11/iOS16.6；本轮文字中的iPhone17/iOS16.6仍待用户核对。

回滚基点：before-l188-increment-20261130，旧IPA：ios-build-7。

# Reconstruction evidence

冷咖啡：操，对象是空盒子日常 2.1 APK，包名 com.lily.emptybox21，versionCode 14，Android 最低 API 24、目标 API 34。

冷咖啡：妈的，MainActivity 使用 android.webkit.WebView 加载 file:///android_asset/www/index.html，并注册 NativeHttp、NativeBridge、NativeUsage，未发现 Unity、Flutter、React Native 或 .so 库。

冷咖啡：他妈的，APK 有 347 个 ZIP 条目、49,536 字节 classes.dex、337 个网页文件、320 张 WebP 图片，没有业务代码壳的静态证据。

## Reused

冷咖啡：操，原 CSS、角色和语料、业务引擎、地点日程、图片、图鉴、记忆和存档序列化保持复用，334 个原网页文件逐字节一致，3 个文件有兼容改动。

冷咖啡：妈的，存储键仍是 emptybox.daily.v3，但 APK 不包含 Android 手机上的用户聊天记录，旧存档跨系统迁移需要另行实际导出。

## Rewritten

冷咖啡：他妈的，UIKit + WKWebView 替代 Android Activity/WebView，保留竖屏、深色、全屏网页和持久化 WKWebsiteDataStore。

冷咖啡：操，URLSession 实现 HttpBridge 的 POST、请求头、JSON、HTTP 状态和错误回传，网页同步调用改为 await，适配 WKScriptMessageHandler。

冷咖啡：妈的，接口证据来自 js/ai.js 的 base + /chat/completions，默认 https://api.deepseek.com/v1，Authorization: Bearer 认证，模型、Key 和自定义接口由用户填写。

冷咖啡：他妈的，每日 20:00 提醒用 UNCalendarNotificationTrigger，测试通知延迟 3 秒，主动消息用 BGAppRefreshTask，保留上下文、最近聊天和待收队列，但调度不等价。

冷咖啡：操，系统朗读用 AVSpeechSynthesizer，在线 TTS 只有包内 voice.js 的 /tools/tts 线索，没有有效服务响应，标记未验证，失败时退回系统朗读。

## Differences, not claimed restored

冷咖啡：妈的，Android 权限门、SYSTEM_ALERT_WINDOW、PACKAGE_USAGE_STATS、开机广播和 GuardService 没有等价 iOS 实现，不伪造授权或统计数据。

冷咖啡：他妈的，App 内守护可返回或去聊天，不锁系统、不拦截其他应用，这是功能差异，不计为完整复刻。

冷咖啡：操，Android 主动消息实际随机等待约 45–109 分钟，与页面约 3 小时的文案不一致，iOS 不承诺固定后台唤醒周期。

## Original defects and missing evidence

冷咖啡：妈的，原 index.html 引用包中不存在的 data/legacy.js，移植移除该引用，没有编造缺失剧情。

冷咖啡：操，真实浏览器测试发现原 finishOnboarding 未调用 bind / inputWatcher，首次完成引导后聊天发送和设置未绑定，移植补齐初始化，不把原包缺陷原封不动交给用户。

冷咖啡：他妈的，voice.js 未在原 HTML 引入，Android 也未注册 NativeVoice，因此 iOS 语音属于补充功能，不声称原语音一比一还原。

冷咖啡：操，没有 Android 真机完整交互录屏和基准截图，未测字体、键盘、滚动、时序和所有剧情分支的像素一致率。

冷咖啡：妈的，Windows 无 Xcode、Apple SDK 或已连接手机，构建和 WKWebView 验证在 Actions 执行，iPhone 11 / iOS 16.6 的安装、通知、后台刷新、选图仍待实机验收。

## Signing

冷咖啡：他妈的，TrollStore 官方 README 支持 iOS 14.0 beta 2–16.6.1、16.7 RC 20H18 和 17.0，截图中的 16.6 在范围内，来源 https://github.com/opa334/TrollStore。

冷咖啡：操，不申请 platform-application、动态签名或禁用沙箱权限，空 entitlements 配合 ad-hoc 签名，标准 Payload/EmptyBox.app 由 TrollStore 安装时重签。

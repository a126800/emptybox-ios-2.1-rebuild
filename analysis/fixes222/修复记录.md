# 2.2.2 修复记录

用户提供 iPhone11 / iOS16.6 实际截图，本轮不把旧版浏览器通过当成本轮真机成功。

- BF-01 全屏人物仅剩头部：统一小窗 CSS 的 !important 高度和 html/body 同名类叠加影响全屏；按 body 的模式分离全屏/小窗，人物 contain 显示，聊天与输入使用有界区域。
- BF-02 输入框在底部被遮住：固定视口减82px没有扣真实导航、安全区和子元素固有高度；改为一层 flex 剩余空间与可见键盘高度。320x568、414x896，三角色、全屏/小窗、键盘开关矩阵检查输入底边与宽度。
- BF-03 手机权限栏：从实际设置 DOM 移除整栏，保留用户主动启用消息时的系统通知申请，不再显示 Android 使用统计控件。
- BF-04 主动消息无法关：按钮缺少处理；旧渲染函数在权限状态 DOM 缺失时提前返回，导致标签仍显示开。修复切换、aria 状态、持久化、统一设置保存与后台取消；关闭时取消待发通知与缓存消息，在途生成不再送达。
- BF-05 默认称呼：应用包内指定旧称呼替换为川野；原存档相应称呼/对话/记忆迁移，其他自定义称呼保留。原 APK 与分析历史证据不修改。
- BF-06 网易云登录不弹窗：file:// 子页面直接读取 parent.IOSBridge，在 WKWebView 中触发 opaque-origin SecurityError。用受限 postMessage 请求/结果桥，只接受 listenFrame 来源和白名单动作；Cookie 与官方登录逻辑仍留原生。新增实际 bundled file iframe 的 WKWebView 原生回归，未使用 HTTP 同源测试冒充真实文件行为。
- BF-07 非节日反复新年快乐：JS Date 直接跨 WKScriptMessageHandler 不能保证序列化，原生缺日期时回退1秒。现在明确 ISO 序列化，原生拒绝缺失/无效/过期日期，删除旧版错误的节日待发与已送达通知。关闭主动消息也取消节日、睡眠主动提醒。

本地检查：tools/check_project.py；tools/web-tests.cjs；tools/companion-tests.cjs；tools/unified-tests.cjs。新布局浏览器WebKit/Chromium通过，原生构建与测试以本次 Actions 原始日志为准。真实 iPhone、真实网易云账号与MiniMax配音未执行；不提前宣称通过。

回滚：保留2.2.1源码与IPA。所有更改仅落在本项目；Git状态修改前为空。

- BF-08 中转站根地址错误：用户截图为根域名直接拼/chat/completions。无凭据实测 /models=404，/v1/models=401（缺Key），证明路径需/v1。日常、陪伴、翻译、后台统一规范根地址、/v1与完整地址，保留自定义前缀；新增真实GET模型列表、去重排序、选择保存、失效提示与手动填写。列表读取不代表模型推理成功，测试连接仍实际发送所选模型请求。
- BF-09 配音：用户明确确认刚刚填错、配音已可用。本轮恢复原可用MiniMax请求/播放逻辑，没有继续重做区域检测或替换服务。
- 验证环境追加：本机出现Playwright/PowerShell内存不足，改用GitHub Actions Ubuntu固定Playwright版本运行WebKit/Chromium完整回归并上传真实输出；不得以失败本地进程称通过。

- BF-10 剧情与日程配音：旧字幕MutationObserver依赖500ms静默和上次文本去重，角色台词快进/重复时触发不可靠、用户输入也可能被误读。改为showLine/finishTyping完成事件，仅角色台词触发；使用说话人映射而非当前页面角色；每条台词独立ID防重复，自动推进等待音频流程完成，切换场景/页面取消未完成的翻译或播放。设置新增明确的“剧情与日程配音”：日语角色配音/关闭/系统中文/旧TTS。默认跟随已启用日语配音，模型与MiniMax配置复用。MiniMax原生服务请求本体未更改。

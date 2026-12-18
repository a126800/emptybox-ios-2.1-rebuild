# 空盒子.伴侣 2.2.2 build 31

基于 2.2.0 的界面整理和功能修复，保留 UIKit + Swift + WKWebView 架构、原角色/剧情资源、聊天、记忆、CG、存档和 Bundle ID。用户确认目标为 iPhone 11 / iOS 16.6；最低 iOS 16.0，arm64。

## 本版变化
- build31：飞行棋补齐四条可见终点跑道、横屏棋盘/控制双栏、完成与未完成对局摘要及历次记录；暂停/离开/新局取消异步AI和语音，所有角色请求串行、身份校验并可重试，存档校验独立棋局结构。build30基础功能和现有功能保持。
- build30：新增独立保存的四人飞行棋：用户与 Load、左见、林创真实轮流掷骰、起飞、移动、吃子、安全格、终点和胜利；三角色按已结算事件调用当前人设并复用现有 MiniMax 日语配音，失败时保留文字棋局。棋局不写入私聊、群聊或三人修罗场。
- build29：修复网页存储超限导致新聊天未落盘、重开退回旧记录；主存档改为应用持久文件、校验与上一份恢复副本，保留旧存档迁移，错误可见并可重试。取消长期记忆400条和修罗场四场自动淘汰，模型上下文仍有长度预算。保留build28全部嘴型、子面板及横竖屏紫光修复。
- build28：横竖屏实际发言者沿透明立绘轮廓柔和亮起并呼吸约2.4秒，随后保持低强度淡紫提示；分句不重复闪动，暂停/历史/后台/退出清除，系统减少动态效果使用静态轮廓。原人物图不加滤镜、不降清晰度。
- build28：修复iOS16重复打开模态弹窗引发的InvalidStateError；表情/服装、阅读、公共记忆在同一弹窗切换内容。嘴型层改用显式像素尺寸，不依赖旧WebKit的非替换元素aspect-ratio计算；减少动态效果时放慢嘴型，不再完全关闭。
- build28：修复修罗场普通正文被误判为格式错误、横竖重复进入沿用旧高度露出主页；接通真实播放驱动嘴型、已有11套服装与表情、自动/手动分句阅读，以及可整理/编辑/清空的独立公共记忆。
- 完整历史保留，公共记忆只从本场公开对话整理；不写私聊记忆。配音嘴型采用开口/闭口贴图，非音素级口型；无音频时按阅读轮次演出。
- 新增「三人修罗场」：三人始终同场、发言者平滑前移并保持三人贴底、按角色人设顺序接话、选择单人/三个人插话、独立记录与取消调度、原 MiniMax 日语音色、七张专用背景和系统照片导入。
- 延续 build20 初始称呼提示、build19 关于页、build18 私聊键盘修复。新增验收记录见 analysis/three-person/ACCEPTANCE.md。
- 修复三角色陪伴聊天输入时立绘上移：舞台固定为设备完整高度计算，立绘完整容纳。键盘仅调整消息与输入区，新增收起键盘入口；热门人设、聊天与记忆不变。
- 人设广场支持三份用户提供的热门人设及封面、自定义创建/编辑/删除、直接粘贴完整正文、单封面、按角色应用/恢复、JSON 导入导出。人设独立保存，不改动长期记忆和聊天。
- 广场沿用主页与设置的紫灰视觉：单列图文卡片、前置应用区、全文复制、正文优先的编辑流程与固定保存栏；兼顾两主题、较大字号与小屏。
- 唯一主页汇总三角色聊天、剧情与日程、群聊、约会、一起听歌、睡眠。
- 唯一设置管理模型接口、MiniMax 配音、个人资料、头像、聊天背景、陪伴行为、主题字号。
- 统一浅深色、安全区、表单与按钮层级；修复三角色键盘布局。
- 替换用户提供的图标，显示名改为“空盒子.伴侣”；删除朋友圈入口和功能，保留旧缓存；不纳入 2.3.0/L188 页面。
- 日语配音统一原生鉴权请求、区域与错误处理、音频解析和播放完毕回调。
- 一起听歌接入网易云官方登录页与“我喜欢的音乐”同步，同时保留本地导入。Cookie 不进入网页业务存储或源码。

## 构建
需要 macOS + Xcode。Windows 通过本公开仓库的 macos-15 Actions 构建。

    python3 tools/check_project.py
    bash scripts/build-ipa.sh
    bash scripts/test-ios.sh

输出 dist/EmptyBox-2.2.2-build31-iOS16-TrollStore.ipa，ad-hoc 签名，无开发者证书和描述文件；安装由设备上的 TrollStore 完成。Actions 仅在构建、校验和模拟器测试成功后发布 Release。

网页回归（Node + Playwright，依赖单独安装）：

    node tools/three-person-session-tests.cjs
    node tools/three-person-web-tests.cjs
    node tools/ludo-tests.cjs
    node tools/ludo-service-tests.cjs
    node tools/ludo-ui-tests.cjs
    node tools/web-tests.cjs
    node tools/companion-tests.cjs
    node tools/unified-tests.cjs
    node tools/persona-library-tests.cjs
    node tools/persona-square-tests.cjs

## 安装与数据
先在现有应用中导出备份，再通过 TrollStore 覆盖安装，Bundle ID 保持 com.lily.emptybox.ios21。避免先卸载，以免丢失本地数据。首次使用可以不配置模型；在线对话、翻译与配音需在设置填写自己的服务配置。通知、录音、图片仅由对应操作触发。

一起听歌 → 网易云官方登录 → 在官方网页选择可用登录方式 → 完成并同步。扫码需要另一台设备；官方页面是否对当前 WKWebView 提供手机号、扫码及账号验证，以真机页面为准。同步按账号读取“我喜欢的音乐”；歌曲受账号、会员、版权和地区限制，服务未返回可播音源时明确报错，不伪造成功。

## 证据与边界
analysis/UI-2.2-OPTIMIZATION.md 记录改动、取舍和验收方式。analysis/browser-tests、analysis/v670/browser-tests、analysis/ui221 保存浏览器回归及截图。云端本次 Actions 的日志、xcresult 与 IPA 校验才代表该次原生结果。

未执行的项目始终单独标记：真实 iPhone 11/iOS16.6 与 TrollStore 安装，真实 MiniMax Key/余额/音色，网易云真实账号扫码或手机号登录、真实私人歌单与播放。浏览器桥和 URLProtocol 夹具仅验证应用行为，不代表第三方服务成功。没有宣称 99% 或 100% 还原。

原始 APK 分析和资源来源记录保留在 analysis/；原作品资源与新增移植代码分别记录，不将原资源宣称为本工程原创。原 APK 未修改。后台唤醒由 iOS 调度，跨应用使用统计与 Android 悬浮窗不虚构为等价能力。

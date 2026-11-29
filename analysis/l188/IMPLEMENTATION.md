# L 1.8.8 增量移植 · 2.3.0

本次在既有 UIKit + Swift + WKWebView 工程上增加功能，不替换旧日常、陪伴6.7、三角色、群聊、约会、朋友圈、睡眠、听歌导入、角色记忆或已有存档。没有宣称100%复刻。

## 已读取的证据

APK：L-1.8.8-分享.apk.1，58,417,774字节，SHA256见apk-evidence.json。70个文件，assets/L.html是821,773字节单页，内联CSS/JS和立绘，DEX是Android WebView外壳，通过LPhone桥接，原生本地HTTP服务器加载网页。无SO、独立数据库或字体文件。Manifest、170个控件、135个函数、接口构造点和资源清单均已保存。

android目录为jadx关键类反编译结果，是静态证据，不是原始源码或运行证明，反编译异常不能直接当原行为。原APK未修改。原APK网页在WebKit执行了启动、搜索、人格编辑、CG/音乐目录四项检查，并保存截图，这不是Android原生执行。当前无连接Android设备。

## 增量功能与入口

进入现有「陪伴功能」，首页底部「聊天工具」或角色聊天右上「更多」。搜索聊天、长按复制/编辑/撤回/末条重答、来信生成/阅读、人格全文与补充、10字段角色档案、关键词记忆、说话分量、视觉模型、24张标签表情库、24张CG、29首原曲目、脱敏备份导出/合并导入、中文系统TTS/识别与额外TTS配置。

13首音乐字节相同，直接指向既有文件；16首音乐和24张JPG增量入包。53个媒体资源逐文件SHA256校验，原有320+209张WebP及原30首曲目保留。

## 数据与兼容规则

唯一根仍是emptybox.daily.v3，新功能数据位于companion.eb_l188_v1，角色映射load/load、zj/zuo、lc/lin。消息编辑/删除使用显式mutateMessage，先读最新根数据，保留并发消息，不经过普通追加合并复活旧消息。重答成功前保留原文。CG复用customCG，手动记忆和聊天复用现模型与服务。

人格默认不替换，只有用户载入APK预设并保存才生效。守护与宣传继续按此前要求移除。导入是按消息合并，不是全量恢复覆盖。支持EmptyBox-L与本次脱敏备份，拒绝格式错误，保留现存Key、日程、CG、未知字段与其他角色。

备份递归剔除Key/secret/password/authorization等凭据字段，本地每日快照在应用打开时保存到应用Documents/Backups；导出用系统分享面板。每日备份不会在Windows产生真实iOS文件，桥协议测试单列。

## 网络与后端证据

静态找到DeepSeek兼容chat/completions、ElevenLabs text-to-speech、MiniMax t2a_v2、OpenAI兼容audio/speech。鉴权Bearer或xi-api-key，实际参数见apk-evidence.json。没有独立登录/支付/服务器存档证据。未获得用户真实服务Key；新增OpenAI兼容与ElevenLabs请求/401处理已用明确夹具验证。测试中的AI回复、原生权限、TTS/ASR结果明确为fixture，不证明真实提供方可用。新增服务全部走现有http.request/HTTPClient。

## 构建与签名

Windows有Python、Node、Java、adb、git和已登录gh，没有本地Xcode。复用已有公开库a126800/emptybox-ios-2.1-rebuild，不另建重复库。GitHub Actions macos-15执行资源验证、arm64设备构建、ad-hoc签名、IPA结构核验和真实iOS模拟器测试，通过才发布。

Bundle ID保持com.lily.emptybox.ios21，最低iOS16.0，ARM64。用户已在本轮直接确认iPhone11/iOS16.6，继续以此为兼容目标，不据此虚构真机测试。没有使用常规开发者证书分发。新增语音识别用途描述，无新增私有entitlement。媒体目录与人格预设以随包脚本读取，不依赖file:// fetch。

## 验证状态

新增浏览器52项通过（原包网页4项＋WebKit24项＋Chromium24项），报告browser-tests/results.json。旧日常32项、Companion38项另列原报告。原生XCTest新增资源/权限检查、WKWebView单条编辑/备份脱敏与file://相册加载，UI测试新增工具入口与返回；其本轮结果以Actions日志为准，未运行前不算通过。

未执行：iPhone11/iOS16.6真机安装、第三方键盘实机、真实AI/TTS/ASR、Android原生服务。

## 已知缺口（非完成项）

完整差异见feature-matrix.csv和json。原L包单页视觉未覆盖现三角色界面；不是逐像素复刻。跨应用屏幕共享、通知监听、全机应用统计、桌面Widget没有iOS实现。原L配额/频率/偏向、原作LORE全部硬编码路由、戳脸身体区域原话、相识天数标签、CG滑动手势未完全对齐。iOS后台使用原系统调度，不是Android前台常驻。MiniMax沿用原日语配音；新ElevenLabs/OpenAI配置与中文系统识别需真实设备与Key验证。

## 复现

```powershell
python tools/analyze_l188.py D:/QQ/L-1.8.8-分享.apk.1
python tools/check_project.py
$env:NODE_PATH='绝对路径/node_modules'
$env:L188_ASSETS='解包目录/assets'
node tools/l188-tests.cjs
node tools/web-tests.cjs
node tools/companion-tests.cjs
```

```bash
bash scripts/build-ipa.sh
bash scripts/test-ios.sh
```

## 回滚

改动前工作树干净，基点tag before-l188-increment-20261130。原APK不变。新版保持BundleID，覆盖更新并先导出备份，勿卸载来保留数据。可重新安装此前ios-build-7的2.2.0版本，新增扩展数据旧版忽略。源码可git diff before-l188-increment-20261130检查，回滚时先保留后续改动，禁止盲目reset覆盖用户新改动。

## 真实构建迭代记录

第8轮设备构建成功，但系统测试出现首次存档启动和返回检查失败，且源码后续被修正取代，已中断该轮，未发布为最终交付。第9/10轮被新的启动修正取代，未计入最终通过结果。原日志由最终交付证据单独保留。

独立WKWebView验收页现在使用临时隔离存储，避免测试数据与正在运行的正式测试宿主相互覆盖。UI验收使用原日常/陪伴窗口的独立标识，原断言全部保留。实际应用默认仍使用持久存储。

陪伴适配器改为各HTML页面同步加载的随包资源，先确认file源和本地存储，再启动业务代码，不再依赖过早的适配器注入。原生桥仍用WKUserScript注入，并显式标识陪伴宿主。随包ios-adapter.js与唯一原适配器逐字节校验，不是第二套存储或网络实现。

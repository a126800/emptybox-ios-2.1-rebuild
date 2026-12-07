# 三人修罗场 · build 26 验收记录

## 基线与回滚
- 用户提供的 ZIP SHA256：9c7975c7761890e6f238c09684a060a35c7c89e09b32ca85c7e93a1614b35494。
- ZIP 没有 .git；实际 project.yml 为 2.2.2 build 20，README 的 build18 已过期。解压后与远程 main 的 ce50cb9dd8cc78893a87eeeb86143cc4de33b628 一致。
- 原压缩包未改动。新功能位于 feature/three-person-scene；archive-snapshot 指向原始提交。无既有未提交修改被覆盖。Bundle ID、entitlements、最低 iOS16、build18 键盘修复与 build19/20 行为保留。

## 实际实现与复用
- UIKit + WKWebView 保留。首页追加横屏/竖屏入口，两种模式均保留三人同场，当前发言者前移、另两人在后方倾听；方向由 UIWindowScene 几何请求和控制器方向掩码管理。
- 原群聊拥有固定台词回退与多人混合响应，未替换它。新场景使用逐角色请求和严格 JSON characterId 校验，无本地台词回退。
- canonical ID：load / zuo / lin；原陪伴模块：load / zj / lc；音色分别为 Japanese_IntellectualSenior / Japanese_SportyStudent / Japanese_InnocentBoy。
- 使用 PersonaLibrary 当前人设、Store.profile、ConversationClock。每次只发送自己的长期记忆，不读取任何人的私聊原文，也不发送其他人的私密记忆。
- 独立 threePersonScene 命名空间和会话 ID，当前 300 条；提示上下文最近 24 条且最多 18000 字符；保留最近四场历史。原群聊与私聊不写入。
- 主动开始，每次最多三轮（9 次），单场自动总上限十轮（30 次）。单人发言仅所选角色回复；三人目标按 Load→左见→林创串行回复。
- 输入暂停后续安排；发送/暂停/历史/背景/退出/后台取消任务，epoch 和原生 URLSession 任务双重隔离。迟到结果不写记录、不发声。
- MiniMax 使用现有官方鉴权与错误解析、翻译、SpeechPipeline 两句预取。新增 resumable 选项默认关闭，只有新场景开启，失败重试从未完成句子继续。
- AVAudioPlayer 真正 play 成功后才发送 playing 回调；stopped 清除提示。背景音乐与一起听歌仅降音量，不调用恢复播放，因此手动暂停的声音不被重启。
- 图片 alpha 轮廓 drop-shadow，240ms，统一品牌淡紫；Reduce Motion 使用静态姓名提示。三人始终单一当前说话者；配音实际播放前不提前换立绘，文字模式与配音失败时跟随文本角色。
- 七张原图实际读取、EXIF 校正、WebP 压缩及缩略图共约 1.06MB。PHPicker 导入自定义图至 Application Support，原子保存、最大12张、删除及坏文件错误处理。
- 参考视频读取 38.64秒，8个关键帧，连续1～4秒解码89帧；未在生产页播放它，也未复制录屏浮层。
- 按用户补充反馈，字幕/输入区让开原立绘腿部；原图本身终止于腿部，未虚构足部素材。键盘仅移动操作层。

## Windows 已执行
- python tools/check_project.py：PASS，337原资源哈希校验，34份JavaScript语法，5份内联脚本，plist/entitlements/凭证扫描通过。
- node tools/three-person-session-tests.cjs：12项 PASS，含显式启动、九次顺序、30次上限、单人/全体对象、迟到响应、输入、取消、重试、文字、存储失败。
- node tools/three-person-web-tests.cjs：WebKit + Chromium 共32项 PASS，含4种横屏尺寸、1/1.3/1.7字号、横屏左右分区、竖屏大立绘、键盘、七背景、导入删除桥、串台拦截、配音失败、取消、旧记录隔离。
- 原有 speech-latency / conversation-clock / bgm-lifecycle / message-bubble / persona-library / persona-square / companion-keyboard / web / companion / unified 测试均执行并通过。
- 旧图片总数断言因新增14张专用图从320增至334而更新；原320张独立哈希/数量验证不变，另验证专用14张。
- 外部网络返回与原生桥在浏览器测试中为隔离夹具，绝不等同真实模型、MiniMax、系统照片选择器、iOS方向或真机测试。
- 真实截图和 JSON 结果见本目录 browser/、scheduler-results.json、regression/、regression-results/。

## macOS 与设备
- GitHub Actions 47745256767：云端浏览器通过，macOS ARM64编译与ad-hoc签名通过；打包校验因旧脚本固定检查build20而失败，模拟器未执行。已更新校验脚本为build22与新增资源数量，再运行本次构建。
- 新增 XCTest：资源、角色私密上下文隔离、真实本地音频播放事件、音乐降音不恢复、非法自定义图ID。
- 新增 XCUITest：真实原生方向切换、当前立绘位置、原生键盘、退出恢复竖屏。
- iPhone11 / iOS16.6 真机、TrollStore 覆盖安装：未执行，本机为 Windows，无已连接对应设备。
- 真实模型服务、MiniMax 日语音频与额度：未执行，未找到或读取用户实际服务配置，未索取明文Key。

## 验收逐项
1. 首页进入/退出和方向：浏览器桥 PASS；原生横竖屏XCUITest PASS（iPhone16 Pro/iOS18.5）。
2. 同场透明立绘与腿部可见：双引擎 PASS；设备待验证。
3. 姓名/当前人设/称呼/音色映射：双引擎 PASS；真实服务听辨待验证。
4. 三人接话与单人/三人目标：调度+业务桥 PASS；真实服务待验证。
5. 柔和紫轮廓/唯一发言者/Reduce Motion：代码+浏览器 PASS；设备待验证。
6. 配音开关/文本/轮次：调度+桥 PASS；真实配音待验证。
7. 插话/暂停/继续/结束/离开/后台取消：调度+桥 PASS。
8. 七图与自定义导入持久化删除：七图真实解码 PASS；原生照片选择器实机未执行。
9. 背景不重置会话不重复请求：双引擎 PASS。
10. 横屏键盘/多行/长文/字号：双引擎 PASS；原生键盘测试PASS（横屏9pt、竖屏8pt）。
11. 模型格式/网络/配音/保存失败：夹具 PASS；真实断网与服务错误未执行。
12. 私聊/设置/人设/记忆/音乐/主页视频：原有回归 PASS。
13. 外部日语配音：未执行。
14. Windows检查 PASS；macOS构建、模拟器独立记录；真机未执行。
15. 夹具仅在 tools、Tests 和 UITests 中；生产页面不展示伪造结果。

## 历史方案记录：单人演出（已被三人同场修正覆盖）
- 新视频 a3a75dad8aa245ab4514b58f62303f80.mp4 已读取：5.735秒、172帧，连续1～4秒89帧；仅参考切换效果。参考截图 c6cd3751-4834-4ae8-adae-27dff5a14e6b 已实际读取。
- 当时的中间方案（已废止）：横屏只显示当前发言者，左侧大立绘、右侧字幕及输入；竖屏采用顶部姓名/场景时间、单人大立绘、半透明字幕、对象按钮、圆角输入和发送。
- 三人仍参与同一公共会话，按实际发言切换角色；横竖切换不新建会话、不重复请求、不重播旧音频。
- 七背景、自定义导入、旧人设、记忆、所有配音设置和其他功能不变。

## 视觉统一修复
- 直接复用原聊天页 stage-top / who / icon-btn / line-view / who-tag / text / chips / chip / composer / composer-mode / send 样式结构。
- 实测对比原页面：台词框18px圆角、rgba(10,8,16,.58)衬底、相同边框；16px字体/30.4px行高；顶栏13px圆角/相同半透明背景；完全相同字体族与SVG发送图形。结果写入 browser/*-ui-parity.json。
- 竖屏立绘按原88%页面高度，背景采用原饱和度与亮度；林创选用项目已有的抱臂姿态，对应参考截图，不补画、不替换角色。
- 横屏采用同一顶栏、台词框、输入控件，仅将立绘与对话分为左右，以免遮挡腿部。多余操作收于设置菜单。

## 云端构建实测进展
- 47749334569（build22）：Ubuntu全部浏览器回归通过；macOS ARM64编译、签名及IPA资源/版本校验通过；XCTest通过。XCUITest在“收起键盘”后场景退出，退出按钮未找到而失败，未作为已完成发布。
- 已修正收键盘按钮在pointerdown失焦引发的移动点击问题，增加“收键盘仍在场景且横屏”的明确断言，再执行build23验证。

## 最终演出修正：三人同场、贴底与丝滑换位（build24）
- 用户最终明确：横竖屏都保留三个人；发言者位于前景，另两人在后方倾听，三人立绘底部均贴屏幕底边。此要求覆盖早期单人隐藏模式。
- 角色图片独立于输入区和安全区，按图片自身比例显示，统一bottom:0与transform-origin:center bottom；缩放或移位过程中底部不离地，不拉伸图片、不伪造足部素材。
- 参考视频重新逐帧读取1.3～3.5秒的12帧与连续片段。采用420ms统一缓动、预解码图片、仅transform/opacity复合动画，避免逐帧改height、重新下载或解码图片。Reduce Motion取消动画并保留姓名识别。
- 按实际播放开始前移发言者；预取不换位。文本模式跟随当前展示，暂停/失败/退出仍沿用原取消机制。
- 横屏键盘输入区改为贴近系统键盘上沿的底部停靠；去掉固定顶部拉伸和多余安全区空隙。收键盘按钮放入输入同一行，字幕缩成可滚动单行区；纵屏同样按真实键盘尺寸停靠。
- 系统iOS键盘本体保持原生，调整的是应用输入条、字幕和避让，不伪造或移动系统键盘。
- 原聊天页字体、圆角、边框、发送SVG、紫灰品牌色沿用；后台角色保留原色，既不黑影也不紫色剪影。
- Windows双引擎32项场景检查，新增每帧底部误差、transform动画实测、三人常驻、图片src不重载和输入条键盘间隙验证；正式生产数据与测试夹具隔离。
- 源码目录在本轮处理中被外部移除；从GitHub已验证的2d6d19d恢复，没有修改原始ZIP，重新应用本轮修复并再次检查。build23成功云端记录为47755424471；build24另列结果，未混用。
- build24已执行：ARM64编译打包与44项XCTest通过；原生键盘输入条间隙为80pt，XCUITest失败，未作为最终安装包交付。真实iPhone11/iOS16.6与TrollStore安装、真实外部模型/MiniMax仍未执行。

## 原生键盘实测修复（build25）
- build24 Actions 47784161139：浏览器回归、ARM64编译打包及44项XCTest通过；新增原生输入条贴边断言发现80pt间隙，因此未标记整体成功。
- 新增scene专用屏幕坐标转换与UIKeyboardLayoutGuide几何，原私聊桥字段保持原行为；keyboardDidChangeFrame完成后再次同步，避免will回调携带动画中间几何。
- 保留真实键盘间隙<16pt断言；增加失败时也导出截图和scene几何日志。待build25实际运行结果。

## 参考源码横屏重排与原生输入修正（build26）
- build25 Actions 47800087870：浏览器、ARM64打包、44项XCTest通过；原生横屏输入条间隙仍为80pt，因此未交付该IPA作为修复完成版。已读取真实原生截图，包含多余的WKWebView网页表单工具栏（上一项/下一项/完成）及键盘候选区域。
- 已实际检查用户新指定的dy-binbin-no-password源码。横屏改成参考的左侧三人舞台＋右侧单一对话面板，面板内显示实际公开消息，保留用户消息与角色姓名；新消息跟到底部，用户上翻时保留阅读位置。原紫灰主题与配音、角色调度、数据不变。
- 舞台顶部由76pt调至36pt，前景角色更大，后方角色0.66比例；使用原1500px立绘，无缩略图放大或重新压缩。聊天面板不使用背景模糊。
- 场景输入通过WKWebView公开inputAccessoryView覆写移除重复网页表单工具栏，保留页面内收键盘按钮；离开恢复原私聊默认工具栏。未写死负80pt偏移。横屏键盘时保留紧凑对象选择。
- Windows当前调度12项通过；WebKit＋Chromium 34项通过，新增右侧真实消息、阅读跟随、面板分区、原图尺寸、无背景模糊和键盘对象选择检查。
- 新增竖屏原生场景键盘验收，与横屏一起检查小于16pt间隙，三人舞台保持不动、收起键盘不退出及最终恢复竖屏。build26 Actions 47813080903 全部通过，结果见cloud-build26/result.json。
- 参考中的表情/换装、独立公共记忆、分句阅读、话题入口、导出等后续建议见reference-review.md；未把这些尚未接入的建议冒充实现。

## build26 最终真实结果
- GitHub Actions 47813080903（6d1d76f9176848b0389f662766aec2e2bfeed278）：SUCCESS；浏览器及全部原有回归、macOS15 ARM64编译、ad-hoc签名、IPA资源和版本校验均通过。
- Xcode16.4，iPhone16 Pro / iOS18.5模拟器：44项XCTest、7项XCUITest，0失败。三人横屏和竖屏分别验证进入、原生方向、三人贴底、键盘前后舞台不动、收起键盘不退出、最终返回竖屏。
- 原生输入框底边到系统键盘上沿：横屏9pt，竖屏8pt；原80pt问题已消失。完整真实截图与日志位于源码同级的build26-验证资料/cloud-build26/，含three-person-native-landscape-keyboard.png与three-person-native-portrait-keyboard.png。
- 本地再次验证IPA：117169498字节；SHA256 9712d0450cdd033d4f17c081ad29a8c9f4366bae1f4ff8c558d7cb364c7acc4b。Bundle ID com.lily.emptybox.ios21，arm64，最低iOS16.0；包内本次JS/CSS与当前源码逐字节一致。
- iPhone11/iOS16.6真机、TrollStore覆盖安装及真实外部模型/MiniMax调用：未执行；模拟器与夹具结果不等同这些外部验证。

- 最新完整浏览器截图/动画测量和原生截图统一存放于源码同级build26-验证资料/；source/analysis/three-person/browser/保留此前各阶段历史证据，不作为build26当前视觉预览。build26真实结果以cloud-build26/result.json与同级验证资料为准。

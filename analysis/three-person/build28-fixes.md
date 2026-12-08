# build28 缺陷修复记录

## 基线
- 远程feature/three-person-scene提交3c8156d（build27），工作树初始无用户修改。先前本地工作目录已不在本机，恢复至2026-12-08/three-person-build28/source。
- 原素材、Bundle ID、配置和现有聊天/独立记忆存储均保留；本次只修改弹窗复用、嘴型绘制及验证。

## BF-TP28-01：所有子面板InvalidStateError
- 原因：场景菜单已showModal，点击子菜单后panel()再次对同一个open dialog调用showModal；旧WebKit抛出截图所示错误，并在填入控件前中断。
- 基线复现：严格旧WebKit状态测试sections=0，正文为The object is in an invalid state。
- 修复：仅dialog尚未打开时showModal，打开时原地替换标题和内容；保留暂停、取消和关闭焦点行为。
- 验证：两方向均从真实菜单点击三个子菜单，服装/表情切换、阅读设置保存、公共记忆编辑保存清空；新增原生点击测试。

## BF-TP28-02：嘴型状态改变但用户看不到
- 旧嘴型层是无内在宽度的span，width:auto依赖aspect-ratio，存在旧WebKit尺寸兼容薄弱点；原测试只校验dataset/opacity，不能证明实际可见绘制。
- 当前WebKit基线可见像素差异存在，未把它说成旧系统实测；增加取消aspect-ratio的兼容压力测试。
- 修复：通过角色未变换布局高度和原图比例计算显式宽高；ResizeObserver仅在尺寸变化时更新，嘴型计时器只切opacity；无逐帧布局测量或重解码。绘制层单独置顶。
- 系统减少动态效果原来直接停掉嘴型，现改为低频开闭嘴，保留人物换位的减少动态规则。
- 验证：三人、双方向、双引擎实际嘴部截图像素差；新增WKWebView真实AVAudioPlayer回调及原生snapshot开闭嘴对比。

## 待验证
- GitHub Actions编译和原生操作结果另记；iPhone11/iOS16.6真机与真实MiniMax配置尚未执行。
- 回滚：远程基线3c8156d与pre-build28原文件副本保留。

## Windows进展
- WebKit 24项场景回归通过，含严格dialog状态、三个子面板控件、无aspect-ratio兼容压力下实际口部截图像素差，以及减少动态模式低频嘴型。
- 原生新增实际菜单点击、真实AVAudioPlayer驱动与WKWebView口部snapshot差异测试，待云端结果，不以现代浏览器当作iOS16真机。

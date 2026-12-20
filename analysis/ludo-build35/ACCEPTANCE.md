# build35字幕位置修复验收

竖屏字幕框下移14px并缩到44px高，控制框底不进入透明立绘顶部16%的脸部保护区；字幕文本可在框内滚动。横屏保持build34原布局。竖屏模拟iPhone刘海和底部安全区。完整应用WebKit与Chromium均通过；截图显示三段真实角色字幕在人物前方且不侵入脸部区域。横屏caption offset仍为0。

- python tools/check_project.py：42 JavaScript语法、5内联脚本、资源、plist/entitlements、凭据扫描通过。
- node tools/ludo-app-tests.cjs：完整页面 WebKit/Chromium横竖屏、各人字幕脸部避让、立绘/桌面几何、键盘安全区测试通过。
- node tools/ludo-ui-tests.cjs：WebKit/Chromium交互回归通过（含骰子、AI走棋、取消、对话/配音、字幕层级）。
- node tools/ludo-tests.cjs：16项规则/存档通过；node tools/ludo-service-tests.cjs：3项人设/身份/取消通过；node tools/ludo-portrait-snapshot.cjs通过。
- 完整截图在本目录 webkit-app-414.png、chromium-app-414.png、横屏截图和键盘截图。
- 当前提交后的云端构建和模拟器结果以Actions为准。iPhone/TrollStore实机未连接；真实MiniMax未调用。

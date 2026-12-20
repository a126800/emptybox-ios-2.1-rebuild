# build34 飞行棋修复验收

## 修改与保留
- 沿用现有UIKit/Swift/WKWebView架构、棋局格式、规则、角色映射、人设与MiniMax服务，Bundle ID不变。
- Load东北红方、林创西南绿方、左见东南黄方；蓝方/骰子西北。横竖屏均不再顶部排三人。
- 九宫圆点骰面；人/电脑先显示掷骰动画，再提交真实规则骰值并保留结果。动画不消耗正式随机值。
- 重复点击不多掷；暂停、后台、插话、新局或退出作废未提交动画，迟到回调不可落盘。
- 字幕独立前景网格行，长文局部滚动；键盘只移动精简输入面板，棋盘和人物不重排。
- 小竖屏可滚动，短横屏按可用宽度调整；保留既有用户未提交改动。

## Windows真实执行
- python tools/check_project.py：通过，42 JS语法检查、5内联脚本、资源引用、plist/entitlements及凭据字面量扫描。
- node tools/ludo-tests.cjs：16项规则/存档检查通过。
- node tools/ludo-service-tests.cjs：3项人设隔离、身份校验、取消通过（夹具）。
- node tools/ludo-ui-tests.cjs：WebKit/Chromium共32项通过；含重复掷骰、取消、电脑点数停留、字幕前景命中、横竖座位、减少动态效果；手动走棋后快速连掷不会被上一回合自动走棋定时器提前推进。
- node tools/ludo-app-tests.cjs：真实index及全量样式双浏览器横竖检查通过；含键盘前后桌面几何一致、字幕不被输入面板遮挡。原生I/O为夹具，不代表真机。
- node tools/ludo-portrait-snapshot.cjs：四基地/52格主路/16格终点路线及正方棋盘通过。
- 原有18组本地检查全部退出0，见local-suite-results.json及日志：私聊、修罗场、配音队列、音乐、存储、人设、键盘、主页等。
- *-app-414.png、*-app-896.png、*-app-keyboard-*.png为完整应用画面；其余UI截图是隔离测试页。已查看横竖及短横屏截图。

## 云端与设备
- 首次云端50579553900：网页回归、ARM64构建/IPA验证及10项UI测试通过；旧启动测试离屏固定5秒读取失败（超时和undefined桥接），阻止发布。修正测试宿主为可见临时窗口、等待脚本就绪、JSON桥接；保留所有原断言。后续50582552310发现迟到resize可覆盖原生键盘高度；已限制网页估算不能覆盖原生测量，补相应断言。后续完整云端结果另存。
- 真实iPhone 11/iOS16.6/TrollStore安装：未执行，当前无接入设备。
- 真实模型/MiniMax日语配音：未执行，未使用用户私有配置；语音队列与身份隔离为夹具验证，不冒充外部调用。

## 回滚
父提交7a50c070fa19e23fb73b63c9d919734535045a43。本轮开始前副本存D:/Codex/releases/emptybox-build34/pre-edit；无关用户改动不纳入提交。撤回本次提交用git revert，不reset或清空存档。

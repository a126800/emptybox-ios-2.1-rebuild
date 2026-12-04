# 2.2.2 build 16：三人物回复独立气泡

## 原因与复现
用户希望像参考图 2 一样，一轮回复的不同台词段分别显示。现有 segmentsOf() 已按换行拆分台词，但 messageEl() 和 animateAssistant() 都把所有段落放进同一个 .bubble。新增测试在修改前真实失败：期望两个气泡文字数组，实际只有“当然……我记住了。那你说说，想我什么。”一个气泡。

## 修改
- 抽出共用 messageRow()/segmentEl()，实时分段显示、历史重绘均一段一个消息行、头像和独立边框；三个角色共用同一路径。
- 使用原有台词段落边界和 700ms 出现节奏，不按标点强制切断完整话语，不改用户输入的多行消息或图片。
- 保留一轮 assistant 原文存档与模型上下文；不把旧存档迁移为多轮，不增加模型请求。原日语配音仍接收完整原文，准备与有序播放机制不变。
- 旁白样式、Load 闯入身份、自定义头像保留；换人物或离开聊天时停止向当前页面追加上一人物的分段动画。
- 保留 build 15 的设备本地时间修复、原 UI、模型/API、音乐、视频开关及 Bundle ID。产品版本仍是 2.2.2，内部 build 16。

## 验证
- node tools/message-bubble-tests.cjs：WebKit/Chromium 各 6 组，共 12 组通过。覆盖三角色已有记录、新回复、退出重进与网页重载、分段间距、每段头像、单句标点不拆、用户换行、旁白与闯入身份、全屏/小屏模式。生成三人物各浏览器截图；动画结束后检查气泡实际可见。
- node tools/speech-latency-tests.cjs、node tools/bgm-lifecycle-tests.cjs、python tools/check_project.py：通过。第三方模型回复为显式夹具，没有使用用户 Key 或伪造线上成功。
- 新增 MessageBubbleTests，在真实 WKWebView 内验证三角色历史/新回复分别出气泡、原文存档保持一轮；原生结果需以最终 Actions 日志为准。
- 上次时间修复 Actions 47263978374 / ios-build-36 已成功：140 项浏览器、36 项原生单元集成和 5 项 UI 测试通过，build 15 IPA 已校验。此次 build 16 将完整重跑且包含时间修复。

iPhone 11 / iOS 16.6、TrollStore 覆盖安装及用户真实服务的结果尚未实机验证。该修复调整的是消息展示分段，没有重做 UI。

冷咖啡：操，本批次分析对象是用户提供的 EmptyBox Companion Android 6.7 APK，不把存在代码等同于 Android 真机行为。

冷咖啡：妈的，静态结构是 Capacitor 与网页业务，10 个 DEX、8 个跨 Android 架构 JS 引擎库、5 个业务 HTML 页面、30 个 MP3，没有打包字体文件，原生布局与字符串另见 native-resource-evidence.json。

冷咖啡：他妈的，全部已发现页面 ID、弹窗、标签、链接和原生引用列于 page-inventory.json，32 项功能对照列于 feature-matrix.csv 和 feature-matrix.json，状态不以按钮存在来判定。

冷咖啡：操，现有 iOS 技术栈保持 UIKit / WKWebView / Swift，原主页和聊天代码不替换，只新增陪伴功能入口和隔离视觉资源，新增能力共用既有 HTTPClient、NotificationService、ProactiveService 与应用打包流程。

冷咖啡：妈的，持久化仍以 emptybox.daily.v3 为唯一业务根，角色 load / zj / lc 映射到旧 load / zuo / lin，旧聊天和记忆双向转换，其余功能存入 canonical.companion，不另建第二套账号、密钥或聊天源。

冷咖啡：他妈的，扩展控制器打开时导入快照，内部页面跳转只初始化一次，返回时回传变更，聊天消息采用按角色去重合并，显式清空记录另走删除方法，原 CG 和未知字段保留。

冷咖啡：操，复用原 APK 的约会、朋友圈、群聊、换装、字幕、配音协议、音乐列表与睡眠计时实现，新版单聊是同一会话的增强视觉入口，不另起网络、记忆或存储服务，旧聊天可继续使用。

冷咖啡：妈的，原 APK 要求 Key 才能进入部分页面，iOS 保留现有离线能力，允许空 Key，用旧离线引擎或原 APK 的本地剧情回复，并在界面提示本地回退，不将它记作真实 AI 服务成功。

冷咖啡：他妈的，网络使用真实原接口结构，聊天为用户配置 Base URL 的 /chat/completions，连接测试为 /models，MiniMax TTS /t2a_v2，ASR /tools/asr 与图片描述接口均保留请求和 HTTP 错误，不填入或生成用户凭证。

冷咖啡：操，录音使用 AVAudioRecorder 生成 16kHz 单声道 PCM WAV，用户主动授权后才开始，角色通话是应用内 AI 语音对话而不是电话网络通话，挂断、静音、免提和取消路径接入原生音频会话。

冷咖啡：妈的，一起听歌保留 IndexedDB 播放列表并保存原音频字节，实际解码和播放交给 AVAudioPlayer，状态回传网页，锁屏控制交给 MPRemoteCommandCenter 与 NowPlaying，后台模式新增 audio，持续后台播放仍需目标手机验收。

冷咖啡：他妈的，后台消息复用已有唯一 BGAppRefreshTask，不能等价于 Android 的前台服务、开机广播或固定15分钟执行，生日与跨年通知使用真实本地通知请求，权限拒绝不会被当作已送达。

冷咖啡：操，前轮用户明确删除的作者宣传、抖音跳转与系统守护不会恢复，新 APK 的 Android 锁机、无障碍和全机使用统计保持关闭，未伪造权限数据。

冷咖啡：妈的，没有连接 Android 设备或模拟器，因此没有 Android 原生逐页录屏和像素基准，没有用户有效服务 Key，因此真实 AI、语音识别、MiniMax 配音、图片理解与云端权限状态尚未验证。

冷咖啡：他妈的，旧版网页回归、扩展网页运行测试、网络夹具、iOS 原生测试与真机验收分别记录，不用较新系统模拟器测试冒充 iPhone 11 / iOS 16.6 真机成功。

冷咖啡：操，Git 修改前检查为干净工作树，已记录起点 803dba0 与工作区快照，本批次代码可按提交回滚，安装保留相同 Bundle ID，建议覆盖安装而非先卸载以保留容器。

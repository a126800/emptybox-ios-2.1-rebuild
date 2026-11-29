冷咖啡：操，当前更新为 2.1.1，应用内作者宣传、抖音入口和守护功能已移除，三名角色键盘布局已重写，原历史来源说明仅作为工程记录保留。

# 空盒子日常 2.1 — iOS reconstruction

冷咖啡：操，这是从用户提供 APK 的真实资源和 JavaScript 重建的 iOS 应用，不是更改文件后缀，尚未证明整机功能达到 99% 一致。

冷咖啡：妈的，目标设备由用户截图确认是 iPhone 11 / iOS 16.6，最低系统设为 iOS 16.0，仅打包原生 arm64 iPhone 可执行文件。

冷咖啡：他妈的，原作者「阿白了个白白白」的界面、角色及作品标识保持保留，原资源的权利与本次新增移植代码分开，不将原作品声明为本工程原创或 MIT 授权。

## Build

    python3 tools/check_project.py
    bash scripts/build-ipa.sh
    bash scripts/test-ios.sh

冷咖啡：操，本地构建需要 macOS 和 Xcode，Windows 通过本仓库 Actions 的 macos-15 执行上述脚本，不需要 Apple 开发者账号、分发证书或描述文件。

冷咖啡：妈的，输出是 dist/EmptyBox-2.1-iOS16-TrollStore.ipa，使用 ad-hoc 代码签名，TrollStore 在安装时重签，未申请无关私有权限。

冷咖啡：他妈的，Actions 执行资源检查、设备版构建、签名检查和真正 WKWebView 模拟器测试，只有通过才发布 Release，原始日志一并保留。

## Reconstruction and evidence

冷咖啡：操，复用、重写、缺证清单在 analysis/RECONSTRUCTION.md，静态证据在 analysis/apk-analysis.json 和 analysis/android，资源哈希在 analysis/asset-inventory.json。

冷咖啡：妈的，原界面、离线对话引擎、角色、剧情、地点日程、记忆、CG 图鉴和自定义图片逻辑可复用，原生网络、通知、朗读及生命周期用 Swift 实现。

冷咖啡：他妈的，原版 Android 跨应用守护、悬浮窗和全机使用统计未等价移植，界面会显示差异，iOS 后台刷新由系统调度，不承诺固定频率或强制常驻。

冷咖啡：操，没有用户 API Key，真实 AI 服务、余额、模型可用性和在线 TTS 未验证，固定测试响应只验证请求与错误处理，不是服务调用成功证据。

## Install and rollback

冷咖啡：妈的，在 iPhone 下载 Release 的 IPA，分享到 TrollStore 并选择 Install，首次运行先选本地模式，再在设置填写自己的接口和 Key。

冷咖啡：他妈的，通知需要用户同意，图片只在选择自定义 CG 时打开系统选取器，不读取通讯录、定位或麦克风。

冷咖啡：操，更新保持相同 Bundle ID 并覆盖安装以保留存档，卸载在 TrollStore 中执行，卸载可能移除数据，回滚可重新安装前一 Release。

冷咖啡：妈的，原 APK 从未修改，网页兼容变化由 tools/prepare_web.py 和 analysis/port-diff.json 追踪。

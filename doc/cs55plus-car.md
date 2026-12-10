# LX Music 车机版 · 长安 CS55 PLUS 第三代

这是独立安装的 **Android 横屏 APK**，应用名为「LX Music 车机版」，包名 `cn.toside.music.mobile.car`。不覆盖手机版，设置、收藏和歌单也独立保存。可通过车机版的「设置 → 备份与导入」导入原应用导出的歌单。

## 下载与安装

1. 打开 [GitHub Actions 构建记录](https://github.com/v200dd/lx-music-mobile/actions?query=branch%3Afeature%2Fcs55plus-car)，点开最近一次成功的 **Build CS55 PLUS car APK**。
2. 从 Artifacts 下载 `LX-Music-Car-CS55Plus-universal`，解压并取出 `LX-Music-Car-CS55Plus-universal.apk`，不要直接安装 ZIP。
3. 在停车状态下，用车机自带的应用安装功能安装 APK（前提是该车机固件允许安装第三方 Android 应用）。APK 的 `minSdk` 沿用手机版的 21，并封装 ARM 32/64 位和 x86/x86_64 库；这些条件不代表原厂车机一定开放安装。

本应用直接运行在车机的 Android 系统上，并非 CarPlay 投屏应用或 Android Auto 应用。第三代 CS55 PLUS 的中控屏尺寸[随配置不同而变化](https://car.autohome.com.cn/config/spec/64615.html)，界面按可用宽高自适应，不假定屏幕分辨率或 DPI。原厂固件的安装入口、音频焦点、方向盘按键和开机唤醒以对应车型、车机版本和实车测试为准。

## 界面

- **播放**：专辑信息、同步歌词、固定上一首／播放暂停／下一首／收藏按钮。正常横屏使用左侧导航；窄窗口改为顶部导航。
- **搜索**：大输入框、平台切换与结果列表；音乐来源和在线播放依赖原有服务及网络。
- **歌单**：收藏、试听和已导入的歌单，支持通过 Android 文件选择器打开本地音乐。
- **设置**：播放顺序、记住进度、音源管理和备份导入。搜索输入、导入文件和调整音源建议在停车时完成。

## 构建

推送到 `feature/cs55plus-car` 自动运行车机工作流。Android 构建任务为 `:app:assembleCarRelease`，结果位于 `android/app/build/outputs/apk/carRelease/`；原手机版继续使用 `:app:assembleRelease`，输出位置不变。

GitHub Actions 可使用长期车机签名：在仓库的 Actions secrets 配置 `CAR_KEYSTORE_BASE64`、`CAR_KEY_ALIAS`、`CAR_KEYSTORE_PASSWORD`、`CAR_KEY_PASSWORD`。未配置时使用当次构建专用的预览签名；不同签名的 APK 不能直接覆盖安装，卸载前记得导出歌单。构建产物附带 `SHA256SUMS`，并验证车机包名、横屏入口、APK 签名、音乐源资源和 Android ABI。

# Android 精简版与内置音源

首次安装默认选中「全豆要」；升级时保留已有选择。在「设置 → 基本设置 → 自定义源」切换。首次打开直接进入首页，不显示项目说明、协议倒计时、二次提示或反骗宣传。「关于 LX Music」、应用更新、音源公告及自定义源管理页的 FAQ 外链均移除。仍可手动导入音源，删除和导入确认、系统权限、致命错误提示不受影响。

音源在构建时生成并随 APK 打包，不在安装后从 GitHub 下载。清单固定到 [pdone/lx-music-source 的具体提交](https://github.com/pdone/lx-music-source/tree/65d3b23c0ba356cb3117979a53493ab9f7473c46)，包含输入与最终生成文件的 SHA-256。Gradle 在合并 Android assets 前准备脚本。第一次构建需要网络，或提供已下载的固定版本源仓库；已校验的输出可复用。

收录 13 个：全豆要、轻量、幻音、长青、非常刀、Fish、Hello World、HYWmusic 公益版、杰翔聚合、溯音、星海、星澜聚合、玉宁熙。其中前 12 个在[筛选时上游状态快照](https://github.com/pdone/lx-music-source/blob/8bc739ef716a214ee20eccbaab8636b4cfe8b567/health-state.json)标为可用；玉宁熙作为备用。Hello World、杰翔和星澜仅保留选定的公开线路。宿主在内置源初始化时不放行 HTTP 请求；脚本公告不显示、不跳转。音源注册成功与每一首歌能否在线播放是两回事。

## 验证及构建

从仓库根目录运行：

```sh
npm ci
npm run test:sources
```

已有上游仓库的本地检出时，可设 `LX_SOURCE_DIR` 为其绝对路径，离线生成资源。维护清单时同时核对源文件版本、两个摘要及公开线路适配；任一摘要不匹配都会使构建失败。APK 的构建和签名仍使用项目原有 Android 流程。本仓库不含本地发布私钥。

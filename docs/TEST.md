# 0.9.6 复现与真机记录

- 从 GitHub 的 v0.9.6 标签下载 ZIP，在独立临时目录核对提交 16774bc，运行 python tools/standalone.py、node tools/data/test.cjs 和 pwsh -File android/build.ps1。离线 HTML 与公开下载逐字节一致。测试签名 APK 与正式 APK 比较了 1,112 个非签名文件，16 个文本文件只有 CRLF 与 LF 的差别。两种签名不能混用。
- Android 16 模拟器的安装、飞行模式和路书恢复见 [手机版检查](UPDATE-0.9.6.md)。WebKit 手机尺寸测试不能替代 iPhone 实机。
- 小米 13、Android 16，手动安装正式包后已确认版本码 8 和主界面启动。锁屏后的 90 秒采样没有新增帧，不计入性能验收。未验证 ARCore 跟踪、户外续航和真实入口。
- 现场采样工具在 main 分支更新。使用 python -m unittest discover -s tools/field/tests 检查机型标签、前后台切换及旧记录兼容性。真机测试步骤见 [采样说明](../tools/field/README.md)。

# 0.9.0 验证记录

| 检查 | 结果 |
|---|---|
| node tools/data/test.cjs | 98 个条目、9604 组起终点和搜索断言通过 |
| node tools/geo/test.mjs | 576 组目标间路线通过。测试拒绝过远和不连通的起点 |
| python tools/ui.py | Chrome 模拟触屏，搜索 X305、路线、相机模拟输入、翻步、到达通过 |
| python tools/ios.py | Playwright WebKit 27.2 手机视口，搜索、模拟定位、GPS 地图、手动路线通过。未覆盖 iPhone 硬件 |
| python tools/offline.py | Chromium 与 WebKit 本地缓存完整下载后，断网刷新、饭卡搜索、换起点、换人通过 |
| python tools/standalone.py 和 python tools/local.py | 生成并打开本地 HTML，搜索、导航、到达通过 |
| python tools/characters/verify.py | 六角色切换、长按、动作切换、静止和销毁通过 |
| Android 16 AOSP x86_64 模拟器 | 正式签名 0.9.0 覆盖安装，包名、版本、首页沙盘和角色显示通过。测试签名包验证拒绝定位、手动引路与系统返回 |
| GitHub Pages | 公开地址 HTTP 200，Chrome 能查询 X305 |

浏览器复测需要 Python 3.11、Pillow、Playwright、Chrome 和 playwright install webkit。检查脚本在本机回环地址启动临时服务，截图写入 output/playwright。模拟坐标不代表实地测试。

尚未验证校内道路和开放入口、iPhone 真机主屏幕缓存、相机与方向传感器质量、安卓 ARCore 真机平面跟踪和长期功耗。线路组合测试只证明算法在当前数据上的一致性。演示前请提前缓存，并准备单文件和视频。

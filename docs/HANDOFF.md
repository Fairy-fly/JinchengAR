# 课堂演示与 Codex 交接

上课前先把[演示视频](https://github.com/Fairy-fly/JinchengAR/releases/latest/download/demo.mp4)和[电脑单文件](https://github.com/Fairy-fly/JinchengAR/releases/latest/download/JinchengAR.html)保存到本地。手机在微信里打不开时，用系统浏览器打开网址。

## 可以直接交给 Codex

请帮我安装并演示 https://github.com/Fairy-fly/JinchengAR 。先确认手机系统和连接的设备。iPhone 用 Safari 打开 https://fairy-fly.github.io/JinchengAR/ 并添加到主屏幕，在桌面应用中点「我的 → 安装与离线使用」完成缓存。不要用 ADB 或尝试安装 APK。安卓优先从 Releases 下载 JinchengAR.apk 和 SHA256SUMS.txt，核对校验值。若用 USB，先核对 adb devices 里的序列号和用户授权，只向指定设备 adb -s SERIAL install -r JinchengAR.apk 。如签名冲突，请不要自动卸载。用 adb -s SERIAL shell am start -W cn.jincheng.guide/.MainActivity 打开。验证首页与花灵、X305、广进门到图书馆手动路线、拒绝定位时能继续使用。正常展示不需要编译或改代码。若需调试源码请克隆 main 分支，参阅 android/README.md。

## 讲解话术

「我做的是一个能带新生认路的校园向导。拿到课表时，直接搜 X305，就能先找到四维大楼西区。这里用图书馆举例，从广进门开始，看和平大楼，再从两湖之间走。遇到路口可以停下来打开相机，跟着地标提示核对方向。也可以把向导换成自己喜欢的花灵。」

「校园模型和花灵用 Blender 制作。我把模型从不同动作渲染成透明画面，让手机连续播放。地图和搜索在手机本地运行，断网也能查。地标路书按照校园资料整理，GPS 则在独立的公开道路地图上找路。目前还没有到现场逐个确认入口，所以到建筑附近还要看门牌。」

## 故障处理

- 教室无定位或不在学校时选「按地标出发」，不要依赖 GPS。选错起点时直接点路线页的起点名称。
- 相机黑屏先回地图。使用 Safari 或 Chrome 的网站权限页重新允许摄像头。微信内置浏览器可能限制摄像头和安装。
- 网页没有花灵时检查「减少动态效果」和系统减少动态设置。网络慢时用电脑离线文件。
- 如需投屏，电脑打开单文件即可，无需让手机传输私人内容。

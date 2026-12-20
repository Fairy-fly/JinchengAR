# 花灵同行 · 0.9.2

## 课堂上这样演示

1. 点搜索，输入「图书馆」，从广进门规划路线，开始按地标走。花灵会转身、迈步、停下来等你。轻点带路中的花灵，她会回头看你。按「下一步」手动翻步，核对门牌再确认到达。
2. 点右上角头像，挑选六位向导之一，往下看「带路动作预览」。快步、停等、回头和面向我都能单独播放。偏好中可关闭振动或减少动态效果。
3. 教室里不依赖 GPS。手机联网困难时在电脑上双击 JinchengAR.html，或播放 [带路录屏](https://github.com/Fairy-fly/JinchengAR/releases/latest/download/motion.mp4)。更多安装、演示和源码运行说明见[交接页](HANDOFF.md)。

## 实现与验证

- Blender 对六个角色的三维网格求姿，输出 318 张透明帧。手机用 Canvas 或 Android 原生图层播放。脚步用于表达行走意图，没有逐步锁定真实地面。手机省电或开启减少动态效果时可暂停动画。
- 户外试用时结合定位进度和朝向调整动作。定位不稳、到达附近或需要核对路口时停止催行。Android 可选 ARCore。iPhone 走 Safari 网页应用路线，摄像头提示依赖浏览器权限与传感器。离线用户更新后请重新下载完整资源。
- Android 16 模拟器已验证覆盖安装、冷启动和缺失 AR 服务退出。签名 APK 中 1098 个网页文件与源码一致。Chrome、WebKit 通过离线复开。WebKit 与电脑单文件通过六位角色切换、行走、回望和动作中断测试。
- [现场记录工具](../tools/field/README.md)可汇总去重、区分版本，另有安卓性能抽样脚本。测试数据仅用于程序自检。尚无真实校园入口复核、真机 AR 定位和持续性能数据。不能用示意路线判断实际通行安全。

## 复测

在仓库根目录运行以下命令，需 Python、Playwright、Chrome、WebKit。录制另需 FFmpeg。

```sh
python tools/standalone.py
python tools/characters/travel_test.py --local
python tools/characters/travel_test.py --webkit
python tools/characters/travel_test.py --record
python tools/offline.py
python -m unittest discover -s tools/field/tests
```

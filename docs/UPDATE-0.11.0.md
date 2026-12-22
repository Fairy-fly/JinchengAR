# 锦城引路 0.11.0 · 花灵领飞

[打开交互预览](https://fairy-fly.github.io/JinchengAR/?v=0110#flight) · [下载安装](https://github.com/Fairy-fly/JinchengAR/releases/tag/v0.11.0)

首页 → 课堂演示 → 体验领飞。左右按钮演示转弯，停下后花灵回望，轻触召回，点花灵名字轮换六个角色。允许相机权限后可将街景换为实时取景。演示方向来自按钮，不能用于实际走路。退出时释放相机。flight.mp4 为浏览器实际操作录屏，街景由程序绘制。

点击首页头像 → 春知意 · 查看精修立绘。4.7 是 Blender 精修造型，调整眉眼、微笑、丝缎和玉饰。飞行动画仍沿用原模型帧，新增倾身、重心滞后、转身与停等缓动。原模型文件请参考 0.9.0 资源，精修脚本见 tools/characters/portrait.py。

安卓实景引路增加步速平滑、转角预告、地面适配和漂移回退。iPhone 用 Safari 打开网页，通过分享添加到主屏幕。导航保留到楼结束。尚未完成 ARCore 手机、真实 iPhone 和校园实走测试。演示中的相机叠加不代表真实空间追踪。

开发回归可运行 node tools/motion.mjs、python tools/flight_preview.py 和 android/test.ps1。录屏需要桌面 Chrome，浏览器测试还需 Python Playwright 与 WebKit。

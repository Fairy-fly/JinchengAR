# 锦城引路 0.15.0 · 回眸招手

[在线体验](https://fairy-fly.github.io/JinchengAR/?v=0150#flight) · [操作录屏](https://github.com/Fairy-fly/JinchengAR/releases/download/v0.15.0/flight.mp4) · [安卓安装包](https://github.com/Fairy-fly/JinchengAR/releases/download/v0.15.0/JinchengAR.apk) · [电脑离线版](https://github.com/Fairy-fly/JinchengAR/releases/download/v0.15.0/JinchengAR.html)

打开课堂演示中的「体验引路」，选择春知意和步行。先走几步，在「你的步速」一栏点「停步」。等她回头、侧头招手，手快放下时点「快走」。她会点头回应，再转身继续领路。也可以在刚停下时立即恢复，看看她怎样收住动作。

春知意 4.7 新增 28 帧招手和 12 帧点头。角色沿用同一个落脚姿势，肩膀先动，手腕随后摆动。正常前进时的短暂回望不触发整套招手。减少动态效果时不强制播放。

安卓原生导航使用相对地面锚点的移动估计来判断停步和恢复。追上时留出收手和转身的余地。网页端在定位有效时依据设备速度或路段进度调整动作。演示页上的速度和间距均为模拟值，切换相机后也一样。

安卓可用同签名 APK 覆盖安装。iPhone 用 Safari 打开在线体验。录像来自浏览器实际交互，街景为模拟画面。原生 AR 的现场表现还需真机验证。

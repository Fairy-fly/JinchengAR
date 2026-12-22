# 锦城引路 0.18.0 · 湖畔与抵达

[试一试](https://fairy-fly.github.io/JinchengAR/?v=0180#flight) · [近景录屏](https://github.com/Fairy-fly/JinchengAR/releases/download/v0.18.0/lakeside.mp4) · [完整演示](https://github.com/Fairy-fly/JinchengAR/releases/download/v0.18.0/flight.mp4)

### 和春知意一起走一段

在模拟街景选择春知意，点「湖畔侧望」。她会停稳，侧身望向右岸，视线落向水面后转回来。点「继续领飞」或「继续步行」再出发。也可以在她望向湖面时直接点左转或右转。

点「抵达示意」可以看她回身、抬腕、摊掌和点头，随后正面等你。实际导航中请先核对建筑标识，点「确认到达」或「到了」才会触发。原生 AR 返回地图后同样需要确认。

### 自动触发范围

- 校园地图提供苹果湖、爱心湖、桃李湖的岸线。侧望使用朝右的专用动作。反向通行时，如果水面在左边就跳过。手势是角色表演，请按路线文字和路标通行。
- 网页仅在定位稳定、远离路口、直行一段并连续观察到附近右侧湖岸时考虑触发。每程同一处一次，与其他环境动作共享 90 秒冷却。
- 安卓原生实景还需短暂停稳，两次定位确认右侧 28 米内有湖岸，且前方直线路段至少剩余 42 米。遇到转弯或定位不稳时优先处理导航。
- 模拟街景由 Canvas 绘制，动作来自 Blender 预渲染序列。课堂按钮可重复使用。相机模式、其他角色及减少动态效果时隐藏这些按钮。录屏使用模拟场景，未做校园现场定位验证。

### 安装

安卓下载 [JinchengAR.apk](https://github.com/Fairy-fly/JinchengAR/releases/download/v0.18.0/JinchengAR.apk)，原有同签名版本可直接覆盖。iPhone 用 Safari 打开在线预览，通过分享菜单添加到主屏幕。JinchengAR.html 可下载用于离线演示。

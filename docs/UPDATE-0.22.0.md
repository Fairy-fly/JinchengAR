## 锦城引路 0.22.0 · 校园导航试用

[打开校园地图](https://fairy-fly.github.io/JinchengAR/?v=0220) · [安卓安装包](https://github.com/Fairy-fly/JinchengAR/releases/download/v0.22.0/JinchengAR.apk) · [电脑离线版](https://github.com/Fairy-fly/JinchengAR/releases/download/v0.22.0/JinchengAR.html) · [课堂演示](https://fairy-fly.github.io/JinchengAR/?v=0220#demo) · [模拟定位回放](https://github.com/Fairy-fly/JinchengAR/releases/download/v0.22.0/GPS-preview-022.mp4)

**这是校内试走版本。** 98 个可查询地点中，36 个可尝试从当前位置规划到附近道路，合计 21 个不同路点。尚无经过校园实走验收的内置入口。请按现场标志、通行规定和实际道路判断。

### 安装与使用

1. Android 下载 APK，已有同签名旧版可覆盖安装。建议升级前先导出收藏备份。iPhone 用 Safari 打开校园地图，可通过分享菜单添加到主屏幕。首次联网后可从「我的 → 安装与离线使用」下载完整资源。
2. 在校园室外搜索「图书馆」，选择「从当前位置出发 · GPS 试用」，允许精确定位。定位误差和距路网距离均须在 20 米内。无 GPS 入口的楼栋可用「去这里」查看地标路书。手动封路期间不提供自动规划。
3. 点击头像，选择同伴和步行或飞行。「看前方」需要后摄和可靠朝向。将手机竖起，对准道路可看到带方向的光带。此层使用屏幕投影，不能判断实际路面及障碍。
4. 在支持 ARCore 且安装了 Google Play AR 服务的安卓手机上，停稳后点「AR」。选定花灵，确认停稳，再缓慢扫描前方平坦地面。识别成功后，光点沿地面移动，接近转弯会减速、变色并显示转向提示。只在当前短路段提供引导。到路口先看现场，返回地图核对后再开下一段。设备或信号不支持时使用地图。iPhone 版没有原生地面锚定。
5. 到达目标路段附近、定位精度在 12 米内时，点击「到了」并核对标志后再确认。GPS 返程会从当前定位重新计算，目标是本次出发时匹配的路段。出发点只在本次页面内存中保留。手动路书仍按选择的起点返程。
6. 课堂无需定位。首页点「课堂演示」，切换花灵和引路方式，再体验图书馆寻宝。演示获得 40 分，退出后恢复原收藏。电脑可在 Chrome 或 Edge 打开离线 HTML。

### 变化与核验

- 新增两座校门内侧、东区田径场与篮球场、西区运动片区及一至五食堂。校门和餐厅编号依据公开几何数据与校园资料对应。东区篮球场和一二三食堂路点仅相距约 5 米，要看招牌确认。宿舍入口仍需补采。
- 修复 GPS 提前到达确认、返程使用默认起点、相邻短折线漏报首次转弯等问题。失去定位或朝向时撤下前进指引。安卓可在「我已停稳」前切换花灵，返回地图保留选择。
- 自动检查覆盖 1,296 组 GPS 起终点组合、9,604 组示意路线、六位花灵动作与安卓方向逻辑。Chromium 与 WebKit 回放检查了定位、到达二次确认与返程。预览视频使用模拟定位和校园模型背景，展示网页实际交互。视频未使用现场摄像头，不能证明地面锚定质量。
- 仍需校内实走、支持 ARCore 的设备实地测转弯，以及 iPhone 真机验收。导出的个人轨迹含精确位置，请私下交回。

[覆盖范围](https://github.com/Fairy-fly/JinchengAR/blob/v0.22.0/docs/COVERAGE.md) · [试走与入口采集单](https://github.com/Fairy-fly/JinchengAR/blob/v0.22.0/docs/FIELD-TRIAL.md) · [路网依据和限制](https://github.com/Fairy-fly/JinchengAR/blob/v0.22.0/tools/geo/README.md)

公开路网数据来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，按 ODbL 1.0 使用。

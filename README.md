# 锦城引路 · Jincheng AR

![锦城引路界面](docs/banner.jpg)

成都锦城学院非官方导览。输入课表上的「X305」、生活里的「饭卡丢了」，或者直接在微缩校园上点一栋楼。六位花灵陪你看地标、读路书、找下一站。

**[直接打开](https://fairy-fly.github.io/JinchengAR/)　·　[下载安卓 APK](https://github.com/Fairy-fly/JinchengAR/releases/latest/download/JinchengAR.apk)　·　[电脑离线版](https://github.com/Fairy-fly/JinchengAR/releases/latest/download/JinchengAR.html)　·　[课堂演示录屏](https://github.com/Fairy-fly/JinchengAR/releases/latest/download/demo.mp4)**

<img src="docs/QR.png" width="184" alt="扫码打开校园导览">

**[0.23.0 从我的位置出发](docs/UPDATE-0.23.0.md)** · [安卓更新](https://github.com/Fairy-fly/JinchengAR/releases/download/v0.23.0/JinchengAR.apk) · [苹果网页版](https://fairy-fly.github.io/JinchengAR/?v=0230)

**[0.22.0 校园试走版](docs/UPDATE-0.22.0.md)** · [试用 APK](https://github.com/Fairy-fly/JinchengAR/releases/download/v0.22.0/JinchengAR.apk) · [模拟定位回放](https://github.com/Fairy-fly/JinchengAR/releases/download/v0.22.0/GPS-preview-022.mp4) · [试走采集单](docs/FIELD-TRIAL.md) · [进入课堂演示](https://fairy-fly.github.io/JinchengAR/?v=0220#demo)

在线版已启用校内试走功能。上方默认安装包保留课堂版。试用版只引到附近道路，尚待校园实走与 iPhone 真机验证。

**[0.21.0 课堂版](https://github.com/Fairy-fly/JinchengAR/releases/tag/v0.21.0)** · [安装及蓝图验收记录](docs/UPDATE-0.21.0.md) · [六位花灵步行实录](https://github.com/Fairy-fly/JinchengAR/releases/download/v0.21.0/walk.mp4)

**[0.20.0 历史演示入口](https://fairy-fly.github.io/JinchengAR/?v=0200#demo)** · [六位花灵步行实录](https://github.com/Fairy-fly/JinchengAR/releases/download/v0.20.0/walk.mp4) · [安装和验收范围](docs/UPDATE-0.20.0.md)

**[0.19.0 重逢与晨昏 · 交互预览](https://fairy-fly.github.io/JinchengAR/?v=0190#flight)** · [操作说明](docs/UPDATE-0.19.0.md) · [录屏](https://github.com/Fairy-fly/JinchengAR/releases/download/v0.19.0/flight.mp4)

**0.10.1**　导航只到建筑，教室号和会议室名仅用于查楼。

**[0.10.0 花迹寻踪与课堂演示](docs/UPDATE-0.10.0.md)**　·　**[0.9.6 手机搜索与沙盘标注](docs/UPDATE-0.9.6.md)**　·　[0.9.5 户外路书和单手操作](docs/UPDATE-0.9.5.md)　·　[0.9.4 入口避让和现场资料预检](docs/UPDATE-0.9.4.md)　·　[98 个地点覆盖清单](docs/COVERAGE.md)　·　[0.9.3 离线路网验签与恢复](docs/UPDATE-0.9.3.md)

**[0.9.2 花灵同行](docs/UPDATE-0.9.2.md)**　·　[查看转身带路与回望录屏](https://github.com/Fairy-fly/JinchengAR/releases/latest/download/motion.mp4)

**[0.9.1 更新与验证记录](docs/UPDATE-0.9.1.md)**　·　封路绕行、路书恢复、路口照片和现场复核工具已加入。现场入口尚未核验。

## 课前安装

- **iPhone / iPad**　在 Safari 中打开上面的网页。微信内请先复制链接到 Safari。点分享 → 添加到主屏幕 → 添加，如出现「作为网页 App 打开」请开启。回到桌面打开锦城引路，在「我的 → 安装与离线使用」下载完整资源，完成后关网重开试一次。推荐新版 iOS。无需开发账号、数据线或安装 APK。
- **Android**　直接下载 JinchengAR.apk，点开安装。需要时只允许本次使用的浏览器或文件管理器安装，完成后关闭授权。推荐 Android 12 以上并更新 WebView。也可用浏览器体验。USB 安装见 [Android 指南](android/README.md)。
- **教室电脑**　保存 JinchengAR.html 后用 Chrome 或 Edge 打开，地图和角色均已内嵌。若下载页显示源码，使用「链接另存为」。离线演示优先走手动路书，摄像头和定位建议使用 HTTPS 网页或手机应用。

## 0.23.0 校园试走版

更新后，在「我的」底部核对版本号。已授权时，首页短暂获取一次定位，课堂演示无需定位。选好目的地，点「去这里 · GPS」。定位不可用时可重试或手选地标起点。导航中点「路线」查看剩余距离、更换目的地或重新定位。

西园 1、6、7、10、11、15、16 栋的楼号按校图推断，只引到附近道路。需实地核对楼牌、可通行路线和入口。原生 AR 地面引导需支持 ARCore 的安卓手机。网页部署需 HTTPS。定位入口回归测试运行 `python tools/gps_entry.py`。

## 一分钟演示

1. 拖动或双指缩放沙盘，点击右侧地图图标看全景，太阳图标切换午后、黄昏和夜景。
2. 搜「X305」查找四维大楼，导航只到建筑。0.23.0 演示时，返回首页，选图书馆 → 手选起点 → 广进门出发 → 按地标出发。旧版用「去这里」打开地标路书。
3. 依次切换和平大楼与四维大楼之间、两湖之间和图书馆附近。点「看前方」叠加相机提示，权限不可用时继续按图走。手动确认到达，试试返程或下一程「顺丰」。
4. 点右上角头像换花灵。轻触、长按角色，试试招手、飞行和接花瓣。点「我的」可管理收藏、语音和减少动态效果。

## 定位范围与安全

- 98 条地点记录，含建筑分区和宿舍。沙盘为美术模型，点位、路书和时间距离是估算，不能据此确认无障碍通行、营业情况、入口或楼层。请按现场标牌判断。
- 0.23.0 试走版有 43 个目标可从当前定位尝试 GPS 引路，对应 28 个独立路点，包含共用同栋楼的服务点。GPS 地图使用独立的公开路网，限校园内、定位精度及离路距离均在 20 米以内。只引到地标附近，未做校园实走验收。偏离时尝试重新计算，不可用时请改用地标路书。
- 路线预览时从「… → 定位与实走轨迹」记录自己的路线，前台运行，到达后保存。可反向复用、主动导出及导入。轨迹和反馈保存在本机，导出的轨迹包含精确坐标，请保护隐私。无账号、无后台定位，应用不上传相机画面与轨迹。网页版加载静态资源会连接 GitHub Pages。
- GPS 路线的「看前方」使用传感器辅助指向。安卓原生 AR 需要受支持的设备、Google Play AR 服务、良好定位和环境跟踪。iOS 采用主屏幕网页应用，不含原生地面锚定。停稳再看屏幕，路口观察来车。

## 开发与复现

网页与安卓共用 HTML、CSS、JavaScript 和 Canvas。安卓通过 Java WebView 提供本地资源、位置、方向、文件和 ARCore。示意路网用最短路搜索，GPS 使用 A*。用 Blender 建模与制作动画，在手机上播放透明 WebP 帧，降低设备要求。

~~~sh
git clone https://github.com/Fairy-fly/JinchengAR.git
cd JinchengAR
python -m http.server 8000 --directory web --bind 127.0.0.1
~~~

访问 http://127.0.0.1:8000/ 。手机访问非本机 HTTP 不具备摄像头和离线安装所需的安全环境，请用上方 HTTPS 地址。

- 修改 tools/data/places.json 或 network.js 后运行 `python tools/data/build.py`。参见 [GPS 数据说明](tools/geo/README.md) 和 [测试记录](docs/TEST.md)。
- 模型源文件单独提供，下载 [Blender.zip](https://github.com/Fairy-fly/JinchengAR/releases/download/v0.9.0/Blender.zip) 并解压到项目根目录。含六位角色和三套校园光照场景。详见 [角色说明](tools/characters/README.md)。运行软件不需要下载模型。仓库直接附上已烘焙的校园图和建筑近景。
- 修改 web 后运行 `python -m pip install pillow`、`python tools/pwa.py` 更新离线清单，再用 `python tools/standalone.py` 生成单文件。发布时将 web 目录内容置于 HTTPS 站点根目录或项目子路径。Android 使用 [构建脚本](android/build.ps1)，自行构建请使用自己的签名。
- 给 Codex 的交接说明见 [HANDOFF.md](docs/HANDOFF.md)。

## 许可

代码基于 [MIT](LICENSE)。花灵衍生自 [Fairy-fly 的四时花旅](https://github.com/Fairy-fly/FourSeasonsAR)，花灵及本项目原创沙盘美术按 [CC BY 4.0](web/characters/LICENSE-Art.txt) 使用，请保留[署名与改动说明](web/characters/CREDITS.txt)。校园地点依据项目方提供的《锦城之声》资料和校园示意图整理，原始截图不随项目发布。地理数据库 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，适用 [ODbL 1.0](web/data/OSM-LICENSE.txt)。第三方 SDK 沿用各自许可。

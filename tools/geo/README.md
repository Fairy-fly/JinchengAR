# 锦城学院公开路网核对

原始数据来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 使用。坐标为 WGS84，经度在前。与手绘校园图无直接投影关系，不能将两者按矩形拉伸叠加。

- [校园边界 612460513](https://www.openstreetmap.org/way/612460513) 保存为 boundary.json。
- [外接矩形数据](https://api.openstreetmap.org/api/0.6/map.json?bbox=103.9433144,30.7232974,103.9536437,30.7340265) 保存为 campus.json，共 2438 个元素，含校外道路及跨区关系。
- 在本目录运行 python extract.py 生成 roads.geojson。默认复用两个本地文件，缺失时 fetch.py 从 OSM API 获取。只保留两端点均落在边界内的 highway 段，过界段与边界点可能遗漏。连通性按共享节点计算，不将平面交叉自动连通。

## 核对结论

24 条有校内路段的 way 共 124 段，近似长 6.0 公里。其中 residential 14 条、unclassified 4 条、service 3 条、pedestrian 2 条、footway 1 条。无向图的四个连通分量分别有 101、8、8、2 个节点。此统计未考虑方向、权限、楼层和步行限制。

广严大道、三湖、和平、四维及 A/B/C 教有命名数据。包围框内未找到 entrance 标签，校门和图书馆也缺少可按中文名确认的入口。可用于道路和地标现场核对，不能由建筑中心推断人行入口。需现场确认校园边界处通行、湖边小路、分岔、临时围挡和公共入口后才能判断可步行性。原始文件不直接接入应用。

## 离线候选路网

后续按 amenity=library 查到未命名的图书馆 [way 770814066](https://www.openstreetmap.org/way/770814066)。校医院和体育馆分别按边界内唯一的 building=hospital、leisure=sports_centre 匹配。A 教采用关系 10691911 的外轮廓。服务点共用所在建筑的道路目标点。

本目录运行 python build.py（需 Shapely 2）会生成 web/data/outdoor.js，运行 node test.mjs 验证 24 个目标的 576 对组合、图书馆、远离道路、孤立桥和无效输入。原始抓取和中间文件不随应用分发。导出的数据库见 web/data/OSM-LICENSE.txt。

GPS 起点必须在校园内，已提供的定位精度和距道路距离各不超过 20 米。路线从道路投影点起算。A* 只使用共享 OSM 端点连通，分段以约 22 米为上限。返回点的 accuracy:15 是接口的示意值，不能当作测量精度。图书馆目标点距轮廓约 9 米，全部地标约 7 至 34 米。终点只代表地标附近，未证明现场开放、入口方向和人行通行性。


(()=>{
const places=[
{"name": "广进门", "aliases": ["大门", "北门", "北校门", "老校门", "老门", "正门", "老大门"], "location": "西源大道沿线，和平大楼与四维大楼之间。请按门名和附近建筑确认。", "source": "口述、图 27", "id": 0, "x": 0.716, "y": 0.88854, "category": "校门", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "严出门", "aliases": ["小门", "南门", "南校门", "新校门", "新门", "新小门"], "location": "西源大道沿线，体育馆与至善大楼之间。请按门名和附近建筑确认。", "source": "口述、图 27", "id": 1, "x": 0.41533, "y": 0.88854, "category": "校门", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "东门", "aliases": ["校东门"], "location": "东区学生公寓附近，与严出门分开。", "source": "上批图 11", "id": 2, "x": 0.06, "y": 0.708333, "category": "校门", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "忠孝大楼", "aliases": ["A教", "忠孝楼"], "location": "认圆顶塔楼和中央圆形连廊。朝广严大道的一侧有库迪咖啡自习室。", "source": "图 2、上轮攻略", "code": "A", "id": 3, "x": 0.498, "y": 0.57333, "category": "教学", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "仁爱大楼", "aliases": ["B教", "仁爱楼", "仁爱大楼南门", "仁爱楼南门", "B教南门"], "location": "中央三角门楣，两旁有尖顶塔楼。信义路和仁爱路之间。 南门入口位置待核对。", "source": "图 3、上批图 6", "code": "B", "id": 4, "x": 0.53533, "y": 0.65509, "category": "教学", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "信义大楼", "aliases": ["C教", "信义楼"], "location": "靠苹果湖，外墙有蓝色玻璃。五楼有自习室。", "source": "图 3–4、27", "code": "C", "id": 5, "x": 0.60467, "y": 0.6658, "category": "教学", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "四维大楼", "aliases": ["锦城卢浮宫", "四维楼"], "location": "红色楼身、深色屋顶，楼前有玻璃金字塔。西区 X 教，中区 Z 教，东区 D 教。", "source": "图 4、口述、上轮攻略", "id": 6, "x": 0.81867, "y": 0.80689, "category": "教学", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "四维大楼 · 西区", "aliases": ["X教", "四维西楼", "四维大楼西楼", "四维西区", "四维西", "四维西教"], "location": "请核对西区的分区标志，具体进楼口待确认。", "source": "口述、图 4", "code": "X", "id": 7, "x": 0.81867, "y": 0.80689, "category": "教学", "parentId": 6, "lat": null, "lng": null, "verified": false},
{"name": "四维大楼 · 中区", "aliases": ["Z教", "四维中楼", "四维大楼中楼", "四维中区", "四维中", "四维中教"], "location": "请核对中区的分区标志，具体进楼口待确认。", "source": "口述、图 4", "code": "Z", "id": 8, "x": 0.81867, "y": 0.80689, "category": "教学", "parentId": 6, "lat": null, "lng": null, "verified": false},
{"name": "四维大楼 · 东区", "aliases": ["D教", "四维东楼", "四维大楼东楼", "四维东区", "四维东", "四维东教"], "location": "请核对东区的分区标志，具体进楼口待确认。", "source": "口述、图 4", "code": "D", "id": 9, "x": 0.81867, "y": 0.80689, "category": "教学", "parentId": 6, "lat": null, "lng": null, "verified": false},
{"name": "和平大楼", "aliases": ["和平楼", "行政楼"], "location": "面对钟表，左边是西楼，中间是主楼，右边是东楼。一楼不互通，楼上有连廊。", "source": "图 1", "id": 10, "x": 0.628, "y": 0.81557, "category": "教学", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "至善大楼", "aliases": ["至善楼", "小剧场", "艺术展厅", "美术艺术展厅", "校企合作研讨室"], "location": "红色楼体中央有大型通廊。东楼有 500 报告厅，北楼有 101 会议室。", "source": "图 5、上轮报道", "id": 11, "x": 0.48133, "y": 0.76544, "category": "教学", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "财务处", "aliases": ["校园卡", "校园卡补办", "补办校园卡", "补卡", "缴费", "报账", "饭卡丢了", "饭卡", "校园卡丢了", "补办饭卡", "一卡通", "学费", "住宿费", "费用", "校园卡挂失", "校园卡遗失", "校园卡补卡", "补校园卡", "饭卡补办", "补饭卡", "学生卡补办", "一卡通补办", "交学费"], "location": "和平大楼主楼二楼大厅。面对钟表找中间的主楼。", "source": "图 1", "id": 12, "x": 0.628, "y": 0.81557, "category": "办事", "parentId": 91, "lat": null, "lng": null, "verified": false},
{"name": "招生就业服务大厅", "aliases": ["招就大厅", "就业大厅", "双选会"], "location": "至善大楼一楼。参加活动请再核对通知上的具体场地。", "source": "图 5、上轮报道", "id": 13, "x": 0.48133, "y": 0.76544, "category": "办事", "parentId": 11, "lat": null, "lng": null, "verified": false},
{"name": "库迪咖啡自习室", "aliases": ["库迪自习室", "A教自习室", "忠孝自习室", "库迪咖啡自习", "A教库迪", "库迪学习室"], "location": "忠孝大楼（A 教）一楼，朝广严大道一侧。", "source": "图 2", "id": 14, "x": 0.498, "y": 0.57333, "category": "教学", "parentId": 3, "lat": null, "lng": null, "verified": false},
{"name": "创新创业实验室", "aliases": ["双创实验室"], "location": "忠孝大楼（A 教）二楼，朝广严大道一侧。", "source": "图 2", "id": 15, "x": 0.498, "y": 0.57333, "category": "教学", "parentId": 3, "lat": null, "lng": null, "verified": false},
{"name": "信义大楼自习室", "aliases": ["C教自习室", "公共自习室", "固定自习室", "单间自习室", "固定座位", "单间自习", "固定自习"], "location": "信义大楼（C 教）五楼。设有公共区和需申请的固定单间。", "source": "图 3–4", "id": 16, "x": 0.60467, "y": 0.6658, "category": "教学", "parentId": 5, "lat": null, "lng": null, "verified": false},
{"name": "图书馆", "aliases": ["借书", "还书", "自习", "电子阅览室", "图馆", "书馆", "借阅"], "location": "博雅广场旁，认蓝色穹顶和白色门廊。", "source": "图 6、上批图 15", "id": 17, "x": 0.72133, "y": 0.59522, "category": "教学", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "劳动教育实践基地", "aliases": ["锦城农场", "农场", "劳动课"], "location": "隔广严大道与忠孝大楼、仁爱大楼相对。", "source": "图 7、27", "id": 18, "x": 0.632, "y": 0.50769, "category": "教学", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "五九广场", "aliases": ["59广场", "59"], "location": "西区四五食堂旁。", "source": "图 21–22、27", "id": 19, "x": 0.52533, "y": 0.43087, "category": "景观", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "锦城大礼堂", "aliases": ["大礼堂", "千人大礼堂"], "location": "图书馆旁，靠劳动路。", "source": "图 14、27", "id": 20, "x": 0.72133, "y": 0.54343, "category": "教学", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "锦城物流服务中心", "aliases": ["快递", "物流中心", "取快递", "快递站", "拿快递", "快递中心", "快递A区", "物流A区", "取件", "取包裹", "拿包裹", "快递驿站"], "location": "图书馆与千人大礼堂后方。按取件通知区分 A 区与 B 区。", "source": "图 14、27", "id": 21, "x": 0.84733, "y": 0.59519, "category": "生活", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "物流中心 B 区", "aliases": ["顺丰", "京东", "邮政", "快递B区", "物流B区", "顺丰快递", "京东快递", "邮政快递", "顺丰取件", "京东物流", "邮政包裹"], "location": "图书馆与千人大礼堂后方。校图将京东、邮政、顺丰标在 B 区，以取件通知为准。", "source": "图 14、27", "id": 22, "x": 0.84733, "y": 0.59519, "category": "生活", "parentId": 21, "lat": null, "lng": null, "verified": false},
{"name": "校医院", "aliases": ["医务室", "校医", "看病", "学校医院"], "location": "忠孝大楼（A 教）对面，孔子像和保卫处附近。", "source": "图 15", "id": 23, "x": 0.43933, "y": 0.54943, "category": "生活", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "西区干洗总店", "aliases": ["干洗", "洗衣", "洗衣卡", "西区洗衣房", "洗衣办卡", "西区洗衣"], "location": "西区 2 栋架空层东侧，靠近 3、4 栋的小房间。", "source": "图 16", "id": 24, "x": 0.608, "y": 0.40987, "category": "生活", "parentId": 74, "lat": null, "lng": null, "verified": false},
{"name": "东区集中洗衣点", "aliases": ["22栋洗衣房", "东区洗衣房", "东区集中洗衣", "集中洗衣房"], "location": "东区 22 栋一楼架空层中部。", "source": "图 16", "id": 25, "x": 0.148, "y": 0.76702, "category": "生活", "parentId": 72, "lat": null, "lng": null, "verified": false},
{"name": "东区独栋洗衣房", "aliases": ["洗被子", "洗窗帘", "大件洗护", "东区洗衣房", "洗大件", "洗被套", "大件洗衣", "东区大件洗衣"], "location": "东区第五超市旁，七食堂侧边、篮球场后方。", "source": "图 16–17", "id": 26, "x": 0.101, "y": 0.775, "category": "生活", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "锦城体育馆", "aliases": ["体育馆", "健身房"], "location": "严出门附近，认银灰色拱顶。健身房在馆内。", "source": "图 7–8、27", "id": 27, "x": 0.34267, "y": 0.81519, "category": "运动", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "室内台球厅", "aliases": ["台球", "桌球"], "location": "东区体育场主席台侧。资料写作主席台左侧，观察方向待确认。", "source": "图 9", "id": 28, "x": 0.25133, "y": 0.76056, "category": "运动", "parentId": 29, "lat": null, "lng": null, "verified": false},
{"name": "东区田径场", "aliases": ["东区体育场", "东区运动场", "第一运动场", "军训", "足球场"], "location": "有主席台和环形跑道，主席台后方是七食堂。", "source": "图 11、25、27", "id": 29, "x": 0.25133, "y": 0.76056, "category": "运动", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "西区综合运动片区", "aliases": ["西区体育场", "西区运动场", "第二运动场", "西区篮球场", "西区羽毛球场", "西区乒乓球", "足球场"], "location": "西区有多个场地，具体球场入口待核。", "source": "图 12、27、上批图 26", "id": 30, "x": 0.61667, "y": 0.22809, "category": "运动", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "东区篮球场", "aliases": ["学生篮球场"], "location": "东区田径场与一二三食堂之间。", "source": "图 9、上批图 8", "id": 31, "x": 0.32467, "y": 0.72654, "category": "运动", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "东区羽毛球场", "aliases": ["羽毛球场"], "location": "近实践东路，认红色钢架和遮雨顶。", "source": "图 10、上批图 8", "id": 32, "x": 0.22333, "y": 0.63937, "category": "运动", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "高尔夫练习场", "aliases": ["高尔夫球场"], "location": "地图标在东区宿舍一带，入口尚待核实。", "source": "图 13、27", "id": 33, "x": 0.173, "y": 0.547222, "category": "运动", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "第一食堂", "aliases": ["一食堂", "1食堂", "第1食堂", "学生一食堂", "学生1食堂", "一二三食堂", "123食堂", "东区一食堂", "一二三食堂一楼", "一二三食堂1楼"], "location": "东区田径场旁，一二三食堂一楼。", "source": "图 17–18", "id": 34, "x": 0.37733, "y": 0.68841, "category": "食堂", "parentId": 96, "lat": null, "lng": null, "verified": false},
{"name": "第二食堂", "aliases": ["二食堂", "2食堂", "第2食堂", "学生二食堂", "学生2食堂", "一二三食堂", "123食堂", "东区二食堂", "一二三食堂二楼", "一二三食堂2楼"], "location": "东区田径场旁，一食堂楼上二楼。可找“锦城二食堂”扶梯标志。", "source": "图 19", "id": 35, "x": 0.37733, "y": 0.68841, "category": "食堂", "parentId": 96, "lat": null, "lng": null, "verified": false},
{"name": "第三食堂", "aliases": ["三食堂", "3食堂", "第3食堂", "学生三食堂", "学生3食堂", "一二三食堂", "123食堂", "花园食堂", "东区三食堂", "一二三食堂三楼", "一二三食堂3楼"], "location": "东区田径场旁，一二三食堂三楼。找“三食堂”扶梯标志。", "source": "图 20–21", "id": 36, "x": 0.37733, "y": 0.68841, "category": "食堂", "parentId": 96, "lat": null, "lng": null, "verified": false},
{"name": "第四食堂", "aliases": ["四食堂", "4食堂", "第4食堂", "学生四食堂", "学生4食堂", "四五食堂", "45食堂", "西区四食堂", "四五食堂一楼", "四五食堂1楼"], "location": "西区五九广场，四五食堂一楼。", "source": "图 21", "id": 37, "x": 0.52533, "y": 0.43087, "category": "食堂", "parentId": 97, "lat": null, "lng": null, "verified": false},
{"name": "第五食堂", "aliases": ["五食堂", "5食堂", "第5食堂", "学生五食堂", "学生5食堂", "四五食堂", "45食堂", "西区五食堂", "四五食堂二楼", "四五食堂2楼"], "location": "西区五九广场，四五食堂二楼。", "source": "图 22", "id": 38, "x": 0.52533, "y": 0.43087, "category": "食堂", "parentId": 97, "lat": null, "lng": null, "verified": false},
{"name": "第六食堂", "aliases": ["六食堂", "6食堂", "第6食堂", "学生六食堂", "学生6食堂"], "location": "和平大楼和至善大楼之间，靠近信义大楼。共两层就餐区。", "source": "图 23", "id": 39, "x": 0.54667, "y": 0.86907, "category": "食堂", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "第七食堂", "aliases": ["七食堂", "7食堂", "第7食堂", "学生七食堂", "学生7食堂", "东区七食堂"], "location": "东区体育场主席台后方，靠近东区宿舍 16–21 栋。共两层就餐区。", "source": "图 24–25", "id": 40, "x": 0.088, "y": 0.85844, "category": "食堂", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "杏岛餐厅", "aliases": ["杏岛"], "location": "杏岛上，靠近网球场。", "source": "图 26–27", "id": 41, "x": 0.336, "y": 0.17269, "category": "食堂", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "瑞幸咖啡", "aliases": ["瑞幸", "luckin", "luckincoffee"], "location": "学生篮球场西南，霸王茶姬与校园第一超市之间。", "source": "上批图 8", "id": 42, "x": 0.337, "y": 0.661111, "category": "商店", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "霸王茶姬", "aliases": ["霸王", "奶茶", "茶姬"], "location": "创业路附近，第一食堂以南。", "source": "上批图 8–9", "id": 43, "x": 0.353, "y": 0.647222, "category": "商店", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "校园第一超市", "aliases": ["一超", "第一超市"], "location": "瑞幸咖啡以南，实践中路以北。", "source": "上批图 8–9", "id": 44, "x": 0.323, "y": 0.673611, "category": "商店", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "茶百道", "aliases": ["奶茶"], "location": "未来楼以南，实践西路附近。", "source": "上批图 7、9", "id": 45, "x": 0.405, "y": 0.536111, "category": "商店", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "库迪咖啡", "aliases": ["库迪", "cotti", "cotticoffee"], "location": "爱心湖西北、广严大道西侧。门店入口待核。", "source": "上批图 6–7", "id": 46, "x": 0.503, "y": 0.565278, "category": "商店", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "蒋记", "aliases": [], "location": "爱心湖以西，广严大道另一侧。", "source": "上批图 6–7", "id": 47, "x": 0.529, "y": 0.540278, "category": "商店", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "校园第五超市", "aliases": ["五超", "第五超市"], "location": "第一运动场与东区公寓之间，附近有独栋洗衣房。", "source": "上批图 11、图 16", "id": 48, "x": 0.116, "y": 0.7625, "category": "商店", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "爱心湖", "location": "校医院和忠孝大楼附近，靠近五九广场。", "aliases": [], "id": 49, "x": 0.47933, "y": 0.52011, "category": "景观", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "苹果湖", "location": "信义大楼旁，至善北路靠教学区的一侧。", "aliases": [], "id": 50, "x": 0.652, "y": 0.72604, "category": "景观", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "桃李湖", "location": "图书馆与四维大楼之间，靠近广进门一侧。", "aliases": [], "id": 51, "x": 0.76667, "y": 0.75937, "category": "景观", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园1栋", "aliases": ["东区1栋", "东1栋", "东园1号楼", "东区1号楼", "东区宿舍1栋", "东区1号宿舍"], "location": "东园宿舍区 · 1 栋。按参考图标注，请核对现场楼号。", "id": 52, "x": 0.27533, "y": 0.60913, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园2栋", "aliases": ["东区2栋", "东2栋", "东园2号楼", "东区2号楼", "东区宿舍2栋", "东区2号宿舍"], "location": "东园宿舍区 · 2 栋。按参考图标注，请核对现场楼号。", "id": 53, "x": 0.29667, "y": 0.63283, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园3栋", "aliases": ["东区3栋", "东3栋", "东园3号楼", "东区3号楼", "东区宿舍3栋", "东区3号宿舍"], "location": "东园宿舍区 · 3 栋。按参考图标注，请核对现场楼号。", "id": 54, "x": 0.318, "y": 0.65654, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园4栋", "aliases": ["东区4栋", "东4栋", "东园4号楼", "东区4号楼", "东区宿舍4栋", "东区4号宿舍"], "location": "东园宿舍区 · 4 栋。按参考图标注，请核对现场楼号。", "id": 55, "x": 0.38333, "y": 0.58394, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园5栋", "aliases": ["东区5栋", "东5栋", "东园5号楼", "东区5号楼", "东区宿舍5栋", "东区5号宿舍"], "location": "东园宿舍区 · 5 栋。按参考图标注，请核对现场楼号。", "id": 56, "x": 0.36867, "y": 0.54913, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园6栋", "aliases": ["东区6栋", "东6栋", "东园6号楼", "东区6号楼", "东区宿舍6栋", "东区6号宿舍"], "location": "东园宿舍区 · 6 栋。按参考图标注，请核对现场楼号。", "id": 57, "x": 0.346, "y": 0.52469, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园7栋", "aliases": ["东区7栋", "东7栋", "东园7号楼", "东区7号楼", "东区宿舍7栋", "东区7号宿舍"], "location": "东园宿舍区 · 7 栋。按参考图标注，请核对现场楼号。", "id": 58, "x": 0.32533, "y": 0.49802, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园8栋", "aliases": ["东区8栋", "东8栋", "东园8号楼", "东区8号楼", "东区宿舍8栋", "东区8号宿舍"], "location": "东园宿舍区 · 8 栋。按参考图标注，请核对现场楼号。", "id": 59, "x": 0.304, "y": 0.47357, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园9栋", "aliases": ["东区9栋", "东9栋", "东园9号楼", "东区9号楼", "东区宿舍9栋", "东区9号宿舍"], "location": "东园宿舍区 · 9 栋。按参考图标注，请核对现场楼号。", "id": 60, "x": 0.41667, "y": 0.44469, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园10栋", "aliases": ["东区10栋", "东10栋", "东园10号楼", "东区10号楼", "东区宿舍10栋", "东区10号宿舍"], "location": "东园宿舍区 · 10 栋。按参考图标注，请核对现场楼号。", "id": 61, "x": 0.396, "y": 0.42024, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园11栋", "aliases": ["东区11栋", "东11栋", "东园11号楼", "东区11号楼", "东区宿舍11栋", "东区11号宿舍"], "location": "东园宿舍区 · 11 栋。按参考图标注，请核对现场楼号。", "id": 62, "x": 0.37533, "y": 0.3958, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园12栋", "aliases": ["东区12栋", "东12栋", "东园12号楼", "东区12号楼", "东区宿舍12栋", "东区12号宿舍"], "location": "东园宿舍区 · 12 栋。按参考图标注，请核对现场楼号。", "id": 63, "x": 0.27, "y": 0.4632, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园14栋", "aliases": ["东区14栋", "东14栋", "东园14号楼", "东区14号楼", "东区宿舍14栋", "东区14号宿舍"], "location": "东园宿舍区 · 14 栋。按参考图标注，请核对现场楼号。", "id": 64, "x": 0.29533, "y": 0.38691, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园15栋", "aliases": ["东区15栋", "东15栋", "东园15号楼", "东区15号楼", "东区宿舍15栋", "东区15号宿舍"], "location": "东园宿舍区 · 15 栋。按参考图标注，请核对现场楼号。", "id": 65, "x": 0.33933, "y": 0.34098, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园16栋", "aliases": ["东区16栋", "东16栋", "东园16号楼", "东区16号楼", "东区宿舍16栋", "东区16号宿舍"], "location": "东园宿舍区 · 16 栋。按参考图标注，请核对现场楼号。", "id": 66, "x": 0.122, "y": 0.8722, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园17栋", "aliases": ["东区17栋", "东17栋", "东园17号楼", "东区17号楼", "东区宿舍17栋", "东区17号宿舍"], "location": "东园宿舍区 · 17 栋。按参考图标注，请核对现场楼号。", "id": 67, "x": 0.09933, "y": 0.82109, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园18栋", "aliases": ["东区18栋", "东18栋", "东园18号楼", "东区18号楼", "东区宿舍18栋", "东区18号宿舍"], "location": "东园宿舍区 · 18 栋。按参考图标注，请核对现场楼号。", "id": 68, "x": 0.3, "y": 0.43654, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园19栋", "aliases": ["东区19栋", "东19栋", "东园19号楼", "东区19号楼", "东区宿舍19栋", "东区19号宿舍"], "location": "东园宿舍区 · 19 栋。按参考图标注，请核对现场楼号。", "id": 69, "x": 0.21467, "y": 0.84035, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园20栋", "aliases": ["东区20栋", "东20栋", "东园20号楼", "东区20号楼", "东区宿舍20栋", "东区20号宿舍"], "location": "东园宿舍区 · 20 栋。按参考图标注，请核对现场楼号。", "id": 70, "x": 0.19267, "y": 0.81665, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园21栋", "aliases": ["东区21栋", "东21栋", "东园21号楼", "东区21号楼", "东区宿舍21栋", "东区21号宿舍"], "location": "东园宿舍区 · 21 栋。按参考图标注，请核对现场楼号。", "id": 71, "x": 0.17133, "y": 0.79294, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "东园22栋", "aliases": ["东区22栋", "东22栋", "东园22号楼", "东区22号楼", "东区宿舍22栋", "东区22号宿舍"], "location": "东园宿舍区 · 22 栋。按参考图标注，请核对现场楼号。", "id": 72, "x": 0.148, "y": 0.76702, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "西园1栋", "aliases": ["西区1栋", "西1栋", "西园1号楼", "西区1号楼", "西区宿舍1栋", "西区1号宿舍"], "location": "西园宿舍区 · 1 栋。按参考图标注，请核对现场楼号。", "id": 73, "x": 0.56133, "y": 0.45802, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "西园2栋", "aliases": ["西区2栋", "西2栋", "西园2号楼", "西区2号楼", "西区宿舍2栋", "西区2号宿舍"], "location": "西园宿舍区 · 2 栋。按参考图标注，请核对现场楼号。", "id": 74, "x": 0.608, "y": 0.40987, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "西园3栋", "aliases": ["西区3栋", "西3栋", "西园3号楼", "西区3号楼", "西区宿舍3栋", "西区3号宿舍"], "location": "西园宿舍区 · 3 栋。按参考图标注，请核对现场楼号。", "id": 75, "x": 0.58533, "y": 0.3758, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "西园4栋", "aliases": ["西区4栋", "西4栋", "西园4号楼", "西区4号楼", "西区宿舍4栋", "西区4号宿舍"], "location": "西园宿舍区 · 4 栋。按参考图标注，请核对现场楼号。", "id": 76, "x": 0.56133, "y": 0.34987, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "西园5栋", "aliases": ["西区5栋", "西5栋", "西园5号楼", "西区5号楼", "西区宿舍5栋", "西区5号宿舍"], "location": "西园宿舍区 · 5 栋。按参考图标注，请核对现场楼号。", "id": 77, "x": 0.6, "y": 0.31135, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "西园6栋", "aliases": ["西区6栋", "西6栋", "西园6号楼", "西区6号楼", "西区宿舍6栋", "西区6号宿舍"], "location": "西园宿舍区 · 6 栋。按参考图标注，请核对现场楼号。", "id": 78, "x": 0.47733, "y": 0.37061, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "西园7栋", "aliases": ["西区7栋", "西7栋", "西园7号楼", "西区7号楼", "西区宿舍7栋", "西区7号宿舍"], "location": "西园宿舍区 · 7 栋。按参考图标注，请核对现场楼号。", "id": 79, "x": 0.45467, "y": 0.34543, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "西园8栋", "aliases": ["西区8栋", "西8栋", "西园8号楼", "西区8号楼", "西区宿舍8栋", "西区8号宿舍"], "location": "西园宿舍区 · 8 栋。按参考图标注，请核对现场楼号。", "id": 80, "x": 0.536, "y": 0.31802, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "西园9栋", "aliases": ["西区9栋", "西9栋", "西园9号楼", "西区9号楼", "西区宿舍9栋", "西区9号宿舍"], "location": "西园宿舍区 · 9 栋。按参考图标注，请核对现场楼号。", "id": 81, "x": 0.51333, "y": 0.29357, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "西园10栋", "aliases": ["西区10栋", "西10栋", "西园10号楼", "西区10号楼", "西区宿舍10栋", "西区10号宿舍"], "location": "西园宿舍区 · 10 栋。按参考图标注，请核对现场楼号。", "id": 82, "x": 0.43267, "y": 0.32098, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "西园11栋", "aliases": ["西区11栋", "西11栋", "西园11号楼", "西区11号楼", "西区宿舍11栋", "西区11号宿舍"], "location": "西园宿舍区 · 11 栋。按参考图标注，请核对现场楼号。", "id": 83, "x": 0.41, "y": 0.29506, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "西园12栋", "aliases": ["西区12栋", "西12栋", "西园12号楼", "西区12号楼", "西区宿舍12栋", "西区12号宿舍"], "location": "西园宿舍区 · 12 栋。按参考图标注，请核对现场楼号。", "id": 84, "x": 0.49, "y": 0.26543, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "西园13栋", "aliases": ["西区13栋", "西13栋", "西园13号楼", "西区13号楼", "西区宿舍13栋", "西区13号宿舍"], "location": "西园宿舍区 · 13 栋。按参考图标注，请核对现场楼号。", "id": 85, "x": 0.46733, "y": 0.24098, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "西园14栋", "aliases": ["西区14栋", "西14栋", "西园14号楼", "西区14号楼", "西区宿舍14栋", "西区14号宿舍"], "location": "西园宿舍区 · 14 栋。按参考图标注，请核对现场楼号。", "id": 86, "x": 0.51933, "y": 0.22024, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "西园15栋", "aliases": ["西区15栋", "西15栋", "西园15号楼", "西区15号楼", "西区宿舍15栋", "西区15号宿舍"], "location": "西园宿舍区 · 15 栋。按参考图标注，请核对现场楼号。", "id": 87, "x": 0.38933, "y": 0.26691, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "西园16栋", "aliases": ["西区16栋", "西16栋", "西园16号楼", "西区16号楼", "西区宿舍16栋", "西区16号宿舍"], "location": "西园宿舍区 · 16 栋。按参考图标注，请核对现场楼号。", "id": 88, "x": 0.43867, "y": 0.2158, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "西园17栋", "aliases": ["西区17栋", "西17栋", "西园17号楼", "西区17号楼", "西区宿舍17栋", "西区17号宿舍"], "location": "西园宿舍区 · 17 栋。按参考图标注，请核对现场楼号。", "id": 89, "x": 0.652, "y": 0.28543, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "西园18栋", "aliases": ["西区18栋", "西18栋", "西园18号楼", "西区18号楼", "西区宿舍18栋", "西区18号宿舍"], "location": "西园宿舍区 · 18 栋。按参考图标注，请核对现场楼号。", "id": 90, "x": 0.592, "y": 0.24543, "category": "宿舍", "parentId": null, "source": "校园示意图，待现场核对", "lat": null, "lng": null, "verified": false},
{"name": "和平主楼", "aliases": ["和平大楼主楼"], "location": "面对钟表，左边是西楼，中间是主楼，右边是东楼。一楼不互通，楼上有连廊。", "source": "图 1", "id": 91, "x": 0.628, "y": 0.81557, "category": "教学", "parentId": 10, "lat": null, "lng": null, "verified": false},
{"name": "和平西楼", "aliases": ["和平大楼西楼"], "location": "面对钟表，左边是西楼，中间是主楼，右边是东楼。一楼不互通，楼上有连廊。", "source": "图 1", "id": 92, "x": 0.628, "y": 0.81557, "category": "教学", "parentId": 10, "lat": null, "lng": null, "verified": false},
{"name": "和平东楼", "aliases": ["和平大楼东楼"], "location": "面对钟表，左边是西楼，中间是主楼，右边是东楼。一楼不互通，楼上有连廊。", "source": "图 1", "id": 93, "x": 0.628, "y": 0.81557, "category": "教学", "parentId": 10, "lat": null, "lng": null, "verified": false},
{"name": "至善北楼", "aliases": ["至善大楼北楼", "101会议室"], "location": "红色楼体中央有大型通廊。东楼有 500 报告厅，北楼有 101 会议室。", "source": "图 5、上轮报道", "id": 94, "x": 0.48133, "y": 0.76544, "category": "教学", "parentId": 11, "lat": null, "lng": null, "verified": false},
{"name": "至善东楼", "aliases": ["至善大楼东楼", "500报告厅"], "location": "红色楼体中央有大型通廊。东楼有 500 报告厅，北楼有 101 会议室。", "source": "图 5、上轮报道", "id": 95, "x": 0.48133, "y": 0.76544, "category": "教学", "parentId": 11, "lat": null, "lng": null, "verified": false},
{"name": "一二三食堂", "aliases": ["123食堂", "东区一二三食堂"], "location": "东区田径场旁，一至三楼分别是一、二、三食堂。", "source": "图 17–18", "id": 96, "x": 0.37733, "y": 0.68841, "category": "食堂", "parentId": null, "lat": null, "lng": null, "verified": false},
{"name": "四五食堂", "aliases": ["45食堂", "西区四五食堂"], "location": "西区五九广场，一楼为四食堂，二楼为五食堂。", "source": "图 21–22、27", "id": 97, "x": 0.52533, "y": 0.43087, "category": "食堂", "parentId": null, "lat": null, "lng": null, "verified": false}
];
// Coordinates traced on the 1000 x 720 illustration. Each row is a path.
// A shared vertex is a junction. No edges have been surveyed.
const lines=[
 '716,641 720,564 720,522 720,480 797,480 848,493',
 '720,564 660,559 592,563 536,548 464,523 422,491 348,443 323,425 300,410 278,393 253,374 228,356 187,325',
 '720,522 675,493 630,452 564,395 523,363 466,321 412,279 386,255 360,230 310,190',
 '675,493 720,480',
 '630,452 713,391 759,351',
 '564,395 622,345 662,309',
 '523,363 564,331 588,313 613,292 622,285',
 '466,321 490,301 506,289 523,276 546,259 567,242 585,227 603,211 635,187',
 '412,279 429,263 449,245 470,228 487,214 508,198 530,183',
 '360,230 381,212 404,192 426,172 447,153',
 '310,190 355,157 403,122',
 '360,230 322,260 275,294 228,330 187,325',
 '412,279 380,305 358,322 328,345 306,368 285,393 260,422 226,450 178,494 133,532 90,565 59,593',
 '466,321 435,348 425,373 416,401 422,491',
 '523,363 516,400 466,440 416,401 367,366 328,345 275,294',
 '464,523 536,471 593,426',
 '592,563 626,542',
 '720,522 775,530',
 '716,641 628,644 540,644 481,644 415,644 361,644 279,644 222,656 157,656 108,656',
 '415,644 410,581 418,543 464,523',
 '418,543 379,557 333,599 279,644',
 '348,443 332,456 316,469 305,482 292,495 269,509 226,529 190,554 154,582 130,606 108,630 108,656',
 '90,565 92,601 108,630',
 '133,532 154,582',
 '178,494 226,529',
 '269,509 315,547 333,599',
 '59,510 115,534 133,532',
 '190,554 209,572 231,590 254,610 279,644',
 '367,366 336,395 300,410',
 '187,325 173,394 226,450'
]
const roads=lines.map(line=>line.split(' ').map(pair=>pair.split(',').map((n,i)=>n/(i?720:1000))))
const nodes=[],edges=[],links=[]
const pointKey=([x,y])=>Math.round(x*1000)+','+Math.round(y*720)
const edgeKey=(a,b)=>[pointKey(a),pointKey(b)].sort().join('|')
function node(xy){
 let i=nodes.findIndex(n=>n[0]===xy[0]&&n[1]===xy[1])
 if(i<0){i=nodes.push(xy)-1;edges.push([])}
 return i
}
function distance(a,b){return Math.hypot((a[0]-b[0])*1000,(a[1]-b[1])*720)*1.65}
for(const line of roads){
 const ids=line.map(node)
 ids.slice(1).forEach((b,i)=>{
  const a=ids[i],d=distance(nodes[a],nodes[b])
  const key=edgeKey(nodes[a],nodes[b])
  edges[a].push([b,d,key]);edges[b].push([a,d,key])
  links.push({key,index:links.length,from:nodes[a],to:nodes[b],meters:Math.round(d)})
 })
}
// Public approach points keep routes off the water and out of dorm interiors.
const access={
 0:[716,641],1:[415,644],3:[516,400],4:[536,471],5:[592,563],6:[720,564],10:[660,559],11:[464,523],17:[720,480],18:[622,345],19:[523,363],20:[713,391],21:[848,493],23:[416,401],27:[410,581],29:[269,509],31:[315,547],34:[418,543],39:[540,644],49:[466,440],50:[660,559],51:[775,530],52:[260,422],53:[305,482],54:[292,495],55:[416,401],56:[348,443],57:[323,425],58:[306,368],59:[278,393],60:[435,348],61:[358,322],62:[386,255],63:[228,356],64:[322,260],65:[360,230],66:[108,656],67:[92,601],68:[328,345],69:[231,590],70:[209,572],71:[190,554],72:[154,582],73:[564,331],74:[613,292],75:[588,313],76:[567,242],77:[585,227],78:[490,301],79:[429,263],80:[523,276],81:[508,198],82:[449,245],83:[412,279],84:[487,214],85:[470,228],86:[530,183],87:[381,212],88:[426,172],89:[635,187],90:[603,211],96:[418,543],97:[523,363]
}
function anchor(p){
 if(p.parentId!=null)return anchor(places[p.parentId])
 if(access[p.id])return node([access[p.id][0]/1000,access[p.id][1]/720])
 const xy=[p.x,p.y]
 return nodes.reduce((best,n,i)=>distance(n,xy)<distance(nodes[best],xy)?i:best,0)
}
const anchors=places.map(anchor)
// Use nearby diagram landmarks as hints only. They do not imply surveyed roads.
function landmark(pt){
 let best=Infinity,name=''
 for(const p of places){
  if(p.parentId!=null||['商店','办事'].includes(p.category))continue
  const d=distance(pt,[p.x,p.y])
  if(d<best){best=d;name=p.name}
 }
 return name
}
const labels=new Map()
for(const l of links){
 const [a,b]=[l.from,l.to].map(landmark)
 l.label=a===b?a+'附近':a+'与'+b+'之间'
 labels.set(l.key,l.label)
}
function nearestSegment(x,y,r){
 if(!Number.isFinite(x)||!Number.isFinite(y))return null
 let result=null
 for(const segment of (r?r.segments:links)){
  const {from:a,to:b}=segment
  const dx=(b[0]-a[0])*1000,dy=(b[1]-a[1])*720
  const u=(x-a[0])*1000,v=(y-a[1])*720
  const t=Math.max(0,Math.min(1,(u*dx+v*dy)/(dx*dx+dy*dy)))
  const d=Math.hypot(u-dx*t,v-dy*t)
  if(!result||d<result.distance)result={...segment,distance:d}
 }
 return result
}
const clean=q=>String(q??'').normalize('NFKC').toUpperCase().replace(/[\s·.\-]/g,'').replace(/幢/g,'栋')
const terms=places.map(p=>[p.name,...p.aliases,p.category].map(clean))
const numerals='零一二三四五六七八九'
const dormNumbers=new Map(Array.from({length:22},(_,i)=>{
 const n=i+1
 const name=n<10?numerals[n]:(n>=20?'二':'')+'十'+(n%10?numerals[n%10]:'')
 return [name,String(n)]
}))
// Preserve room numbers without changing legacy numeric IDs in saved lists.
const placeKey=p=>p.room||p.id
function savedPlace(key){
 if(Number.isInteger(key))return places[key]
 if(typeof key==='string'&&/^[ABCXZD]\d{3,4}$/.test(key))return search(key)[0]
}
function search(q){
 let s=clean(q)
 if(!s)return String(q??'').trim()?[]:places.slice()
 if(/^[ABCXZD]$/.test(s))s+='教'
 if(/^[0-9]+$/.test(s)&&s!=='59')return []
 if(/^(?:[东西][园区]?)?\d+(?:栋|号楼)宿舍$/.test(s))s=s.slice(0,-2)
 s=s.replace(/[一二三四五六七八九十]+(?=栋|号楼|号宿舍|号公寓)/,name=>dormNumbers.get(name)??name)
 const laundry=s.match(/^([东西])?[区园]?(?:宿舍)?(\d+)(?:栋|号楼)(?:洗衣房|洗衣点|洗衣|干洗店|干洗)$/)
 if(laundry){
  const [,side,n]=laundry
  if(n==='22'&&side!=='西')return [places[25]]
  if(n==='2'&&side==='西')return [places[24]]
  return []
 }
 if(s==='仁爱南门')return [places[4]]
 const meal=s.match(/^(?:学生|第)?([一二三四五六七1-7])食堂(?:([一二三123])楼)?$/)
 if(meal){
  const n=Number(meal[1])||numerals.indexOf(meal[1])
  const floor=Number(meal[2])||numerals.indexOf(meal[2])
  if(meal[2]&&![[],[1],[2],[3],[1],[2],[1,2],[1,2]][n].includes(floor))return []
  return [places[33+n]]
 }
 const room=s.match(/^([ABCXZD])(?:教)?(\d{3,4})(?:室|教室)?$/)
 if(room){
  const p=places[{A:3,B:4,C:5,X:7,Z:8,D:9}[room[1]]],num=room[2]
  return [{...p,room:room[1]+num,location:room[1]+num+' · '+(+num%2?'单号':'双号')+'，请按楼内导视核对教室。'+p.location}]
 }
 const dorm=s.match(/^([东西])?[园区]?(?:宿舍)?(\d+)(?:号楼|栋|号宿舍|号公寓)$/)
 if(dorm)return places.filter(p=>p.category==='宿舍'&&p.name.slice(2)===dorm[2]+'栋'&&(!dorm[1]||p.name[0]===dorm[1]))
 if(s==='南门')return [places[1]]
 if(s==='北门')return [places[0]]
 if(s==='库迪'||s==='库迪咖啡')return [places[46],places[14]]
 if(s==='一二三食堂'||s==='123食堂')return [96,34,35,36].map(i=>places[i])
 if(s==='四五食堂'||s==='45食堂')return [97,37,38].map(i=>places[i])
 if(s==='东区洗衣房')return [places[25],places[26]]
 if(s==='快递')return [places[21],places[22]]
 if(s==='自习')return [places[17],places[14],places[16]]
 if(s==='宿舍')return places.filter(p=>p.category==='宿舍')
 if(/^([A-Z]|[0-9])/.test(s)&&s.length<2)return []
 return places.map((p,id)=>({p,score:Math.min(...terms[id].map((term,i)=>term===s?(i?1:0):term.startsWith(s)?2:term.includes(s)&&(!/^\d/.test(s)||!/[0-9]/.test(term[term.indexOf(s)-1]))?3:4))})).filter(r=>r.score<4).sort((a,b)=>a.score-b.score).map(r=>r.p)
}
function route(fromId,toId,blocked=[]){
 const closed=blocked instanceof Set?blocked:new Set(Array.isArray(blocked)?blocked:[])
 if(!Number.isInteger(fromId)||!Number.isInteger(toId))return null
 const a=places[fromId],b=places[toId]
 if(!a||!b)return null
 const start=anchors[fromId],end=anchors[toId],cost=nodes.map(()=>Infinity),prev=[],seen=new Set()
 cost[start]=0
 for(;;){
  let u=-1
  cost.forEach((c,i)=>{if(!seen.has(i)&&c<(cost[u]??Infinity))u=i})
  if(u<0)return null
  if(u===end)break
  seen.add(u)
  for(const [v,d,key] of edges[u])if(!closed.has(key)&&cost[u]+d<cost[v]){cost[v]=cost[u]+d;prev[v]=u}
 }
 const path=[end]
 while(path[0]!==start)path.unshift(prev[path[0]])
 const points=path.map(i=>nodes[i])
 if(points.length===1)points.push(points[0])
 const meters=Math.round(cost[end]),minutes=Math.ceil(meters/75)
 const heading=(p,q)=>Math.atan2((q[1]-p[1])*720,(q[0]-p[0])*1000)
 const steps=[]
 points.forEach((pt,index)=>{
  let text
  if(!index)text=meters?'从'+a.name+'出发':'示意图未区分这两处入口，请核对标志'
  else if(index===points.length-1)text=meters?'到达'+b.name+'附近':'请核对'+b.name+'的现场标志'
  else{
   const diff=heading(pt,points[index+1])-heading(points[index-1],pt)
   if(Math.abs(Math.sin(diff/2))<.27){
    if(pt[0]===.72&&pt[1]===.725)text='从苹果湖与桃李湖之间直行'
    else if(pt[0]===.72&&pt[1]===564/720)text='经过和平大楼与四维大楼之间'
    else return
   }else
   text=Math.sin(diff)>0?'在路口右转':'在路口左转'
  }
  if(steps.length)steps[steps.length-1].meters=Math.round(cost[path[index]??end])-Math.round(cost[path[steps[steps.length-1].index]])
  steps.push({index,text,meters:0})
 })
 const segments=path.slice(1).map((v,index)=>{
  const from=points[index],to=points[index+1],key=edgeKey(from,to)
  const meters=Math.round(cost[v])-Math.round(cost[path[index]])
  return {key,index,meters,from,to,label:labels.get(key)}
 })
 return {points,meters,minutes,steps,segments,verified:false}
}
globalThis.Campus={places,search,route,roads,nearestSegment,placeKey,savedPlace}
})()

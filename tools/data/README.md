# 地点目录与示意路网

在仓库根目录运行以下命令。生成步骤仅需 Python 3 标准库，测试使用 Node.js。

    python tools/data/build.py
    node tools/data/test.cjs

places.json 保留固定数字 ID、父子关系、别名、类别、相对位置提示、来源说明与归一化示意坐标。学校建筑、宿舍和门店均为资料整理，未核实通行、店铺营业状态、收费及室内入口。教室搜索保留原号码和单双号，不能验证教室存在。搜索词与预期单独维护在 cases.cjs，数字代表第一候选，数组要求完整候选按指定顺序返回。性能样本仅测本地 Node 同步搜索调用，不包含渲染和手机端交互。

## 手动绕行

Campus.route(a,b,blocked) 只对示意图生效。起终点参数是整数地点 ID。第三个参数可省略，也可传数组或 Set，每个值为一条无向边的 key，封闭后双向避让。无路、地点无效时返回 null。同一接近点返回零距离路线和空 segments。结果不保留封闭状态，由调用方管理封闭列表。

每条 segments[i] 从 points[i] 连到 points[i+1]。长路径在转角和路口处分段，每个分段可单独关闭。steps[j].index 到 steps[j+1].index 之间可能经过多段，若要关闭整步，请选取 segments.slice(steps[j].index,steps[j+1].index) 的所有 key。label 由临近地标生成，不是道路名称。key 由两端在 1000×720 底图的整数像素坐标排序生成，绘制方向不影响 key。重新绘制底图后请清空旧的封闭列表。

Campus.nearestSegment(x,y,route) 接受地图归一化坐标，指定路线时仅搜索该路线，省略路线时搜索所有示意道路。返回含 key、from、to、index、label、meters 和 distance 的对象，无候选时返回 null。distance 采用原图像素单位，点击容差需按当前显示缩放换算。

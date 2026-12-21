# 手工复核的室外步行网络

本目录不提供任何校园实测路线。应用不内置测试包。所有测试坐标、路名、审核与授权字段均为虚构，仅用于验证代码。

维护流程见[采样分段](DRAFT.md)、[资料预检](PREFLIGHT.md)与[离线签发](SIGNING.md)。发布候选应按本页字典另建，不保留草稿的 format、sampleIndex 或 candidatePlaceId。

## 接入

从 web/data/verified.js 导入 verifiedNetwork。只有可信来源经过人工或签名核验、授权和照片凭据对照后的包才可用于实地发布。模块只检查数据声明和结构，无法确认复核者身份、照片真实性、当前开放情况或发布签名。

    const network = verifiedNetwork(data)
    const result = network.route(fromID, toID, {stepFree: true, blocked: disabledIDs})

无效结构、发布包过期或未获授权时构造函数抛出异常。应保留已知可用包，展示错误，禁止自动切换到示意路线。network.version 是发布版本。地点 ID 为整数，blocked 为字符串数组或 Set，可含节点和边编号。每次导入前将可信停用记录与历史 withdrawn 取并集并持久化，回退时仍传入并集。不能将过期停用记录自动清除。另将本次避让的编号加入 blocked。双向物理封路必须同时列出两个方向的边，或者关闭对应节点。

无路、目的地不支持或同一地点时返回 null。路线从所有可用起点入口中择短，必须对照 points[0] 确认实际出发位置。若需指定入口，在 blocked 排除其它候选。路线终止于目的地入口，不能把其它入口当作中转节点。points 为 WGS84 采样和插值点，accuracy 沿用采样值，插值取两端较大值。steps 依次给出 text、photo、目标点 index、edgeId、kind、本段 seconds 和累计 elapsedSeconds。最后一项为入口核对，edgeId 为 null，与上一步共享末点。crossing 和 steps 需停用 AR 指向。总长 meters 由折线估算，seconds 采用每秒一米，minutes 向上取整。edgeIds 保留有向行进顺序，entrance 给出目标入口名称，entranceId 是避让该门时使用的节点编号。

每次规划、出发和途中恢复均应重新计算。行程经过的边或入口变化时先暂停并让用户确认。不会等待未来开放，只有从规划时刻到预计通过时刻连续允许通行的节点和路段才会参与计算。实际速度、设备时钟和现场封闭变化会影响结果。

## 数据字典

- 包含 schema 为数字 1、version 为编号、source 为来源说明、withdrawn 为停用 ID 数组（无停用时填空数组）、nodes 与 edges 两个数组。节点上限 5000，边上限 20000。编号允许拉丁字母、数字、下划线、点、冒号和短横线，最长 96 字符。节点与边共用唯一编号空间。
- 发布包以及每个节点、每条边均独立填写 authorized 为 true、revoked 为 false、reviewers 为至少两个不同审核代号、evidence 为非空凭据编号数组、reviewedAt 与 expiresAt 为 UTC ISO 时间（秒或三位毫秒，以 Z 结尾）。现场复核时间不得晚于发布复核。凭据编号只作引用，照片须另行检查授权，避免个人信息和无关图像。
- 每个节点和边还需 status 为 open、access 为 public、indoor 为 false、level 为 0，night 与 stepFree 分别为允许夜间通行、允许无台阶通行的布尔值。hours 填字符串 all 或每日时段数组，每项为两个 HH:mm 字符串，支持跨午夜，结束时刻不含。使用北京时间，夜间定义为 20 时至次日 6 时。这是保守的应用筛选约定，实际开放时间以包内 hours 和现场为准。非公开、关闭、门禁、室内和跨楼层一律排除。无台阶标记不保证其它无障碍条件。
- 节点含 id、name、kind（junction 或 entrance）、lat、lng、accuracy（米，须大于零且不超过 20）。入口另填 placeId 和 photo 来向照片编号。每个节点至少接一条边。
- 每条边含 id、from、to、kind（walk、ramp、steps 或 crossing）、photo、text 行进提示和 via 中间轨迹点数组。起终点直接引用节点，via 仅填中间点，无中间点填空数组。相邻距离须大于零且不超过 90 米。每个转角和岔路应建独立节点。反向通行须另建反向边并提供独立来向提示和照片。几何相交不会自动连通。楼梯不能声明无台阶。路线输出须少于 7000 米且不超过 2500 点。

## 单元测试与临时回放

在仓库根目录运行以下命令。第二条需指定临时目录，拒绝覆盖已有文件。生成的 unit-only.json 含虚构的 0 至 17 路线，24 小时后过期。仅在隔离的测试配置中导入，用完清除，严禁打包或现场使用。

    node --test tools/verified/tests/network.test.mjs
    node tools/verified/tests/fixture.mjs <临时目录>

# 离线路网签名

工具只在本地操作文件，要求 Python 3.10+、Git 和 Python 的 cryptography 库。测试使用 Python 3.11、cryptography 51.0.1。建议使用独立虚拟环境，安装依赖后可离线运行。以下命令在仓库根目录执行，按系统调整 Python 命令和路径。

    python -m pip install cryptography
    python tools/verified/sign.py --help

## 1. 建立独立发布身份

在本机项目外、任何 Git 工作树外、未被同步服务管理的本地磁盘上预先建立专用目录。限制目录仅密钥持有人可访问。不要使用项目内的隐藏目录、临时共享目录或云盘。Windows 文件权限继承自父目录，需事先核对目录 ACL。POSIX 新文件权限上限为 0600。

PowerShell 示例假定专用目录已建好。

    $key = Join-Path $env:LOCALAPPDATA "JinchengOfflineKeys/road.pem"
    python tools/verified/sign.py init --key "$key"

在交互终端两次输入独立口令，至少 12 个字符。命令不会通过参数或环境变量接收口令。工具以加密 PKCS#8 PEM 格式保存 P-256 私钥并打印一行公钥指纹。不要将口令、私钥、备份或屏幕截图放入仓库、发布包、聊天或上传服务。私钥和恢复口令应分开离线保管。工具拒绝覆盖文件，目录无法判定为仓库外时停止操作。

将首次生成的指纹通过可独立核实的渠道交给验收人员。指纹可公开。不要从待验包里直接取出公钥算指纹再将它当作可信依据。轮换或丢失密钥时应先停用旧指纹，重新核准新指纹并通知所有接收方。备份包的安全停用清单必须保留。

## 2. 签发已复核包

先依照 [路网字典](README.md) 核实来源、授权、独立复走、照片、时效、开放时间、撤销记录并用应用的 verifiedNetwork 做完整结构和通行检查。签名工具只检查顶层版本、授权状态和基础结构，不核验现场事实。检查最终输入文件中没有个人信息或秘密。签名包可被任何人解码。

    python tools/verified/sign.py sign reviewed.json --key "$key" -o roads.signed.json

输入是第一版 UTF-8 JSON 路网。工具去掉开头的 UTF-8 BOM，保留其余字节、空白、键顺序和行尾。它拒绝重复 JSON 字段、显式撤销或未授权的包，签名后先在内存验签，再以新文件写出并打印所用公钥的指纹。若该指纹与既有发布身份不符，停止分发。仅分发确认后的签名包，不能分发密钥。

## 3. 接收和验签

将下方占位符替换为先前独立核准的 64 位小写十六进制指纹。

    python tools/verified/sign.py verify roads.signed.json --fingerprint <可信指纹>

成功时退出码 0，标准输出只有指纹。失败时返回非零，不能自动覆盖上一个可信版本。验签成功仅说明内容与指定公钥匹配。仍需检查版本是否回退、数据是否过期、授权是否有效，并合并本地长期停用清单。旧签名本身不会随路段关闭失效。

## 格式和互操作

顶层恰有四个字段，二进制值均使用带标准填充的 Base64，无换行。

| 字段 | 含义 |
| --- | --- |
| format | 固定字符串 jincheng-road-signed-v1 |
| payload | UTF-8 无 BOM 原始路网 JSON 字节 |
| publicKey | DER 编码的 SubjectPublicKeyInfo 公钥 |
| signature | ECDSA P-256、SHA-256 对原始 payload 字节签名。r 和 s 各为 32 字节无符号大端整数，依次拼接，共 64 字节 |

公钥指纹为 DER SPKI 字节的 SHA-256 小写十六进制。Web Crypto 用 spki 导入公钥，namedCurve 使用 P-256，verify 使用 ECDSA 和 SHA-256。验签前不要解析再序列化 payload。

## 测试

    python -m unittest discover -s tools/verified/tests -p test_sign.py

用仓库外临时目录和一次性口令，不使用真实发布密钥。覆盖加密私钥、项目与 Git 树拒绝、拒绝覆盖、BOM 与原文保留、指纹不匹配、篡改、撤销和错误口令。存在 Node.js 时额外用 Web Crypto 验签。测试中的路网仅为签名互操作占位，不能用作现场验收输入。

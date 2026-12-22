# 六花灵的生成和复核

运行时只依赖 web/characters。保留该目录里的 CREDITS.txt 和 LICENSE-Art.txt。页面以 ES module 引入 index.js，调用 createSpirit(容器, 0)。容器需有宽高。以 0 至 5 表示春知意、夏日花涧、秋叶漫舞、冬雪灵、时见和星眠。

- setCharacter(i) 切换同一容器的向导。
- play(name) 支持 idle、wave、guide、left、right、joy、curious、petal、fly、hover、land、arrive 和 touch。fly 一次起落，hover 持续飞行，land 落定。左转镜像右转，时见和星眠托举手中物件并用金砂或星轨引路。动作别名会共用片段。
- look(x, y) 传入屏幕方向，范围 -1 至 1，向右向下为正。仅在待机时启动眼部局部跟随。
- setStill(true) 暂停动画。轻触触发欢喜，长按约半秒触发好奇。
- destroy() 释放事件、画布和缓存。交互层响应系统减少动态效果选项。

## 从仓库内的模型重建

使用 PowerShell 在本文件所在目录运行。需要 Blender 4.5、NVIDIA OptiX 和带 Pillow 的 Python。六份带贴图的源文件在 models/。另需带 libwebp 的 FFmpeg 并加入 PATH。无需下载外部美术资源。模型可编辑版本可用 save 选项写出到此目录，约需额外 190 MB。只写模型时在 save 后追加 skip_render。

    blender -b --python-exit-code 1 -P check_sources.py
    blender -b --python-exit-code 1 -P spring.py
    python encode.py
    blender -b --python-exit-code 1 -P perform.py -- 1 2 3 4 5
    python prepare.py
    python review.py
    python verify.py

perform.py 读取 models/ 的五份 Blend，其中已包含锦城花径38的原模型及 4.3 的独立饰物。相机空间形态键控制重心、头部、衣摆和手势。夏、秋两人沿网格连接关系计算手臂权重。片段 1–16 待机、17–32 引路、33–45 回应、46–56 起落。修改单人时只传对应数字。脚本不会改写原模型。

spring.py 用 models/春知意_4.6.blend 生成 458 帧，追加 -- sample 只渲染第一帧。encode.py 将完整序列编码到 render/webp/，prepare.py 复制到网页目录并生成六张全身图和头像。重做春知意时请使用新的 render/ 目录以免复用上一版帧。已有网页帧时可以跳过 spring.py 和 encode.py。review.py 额外生成 review.jpg。verify.py 用 Python Playwright 和 Chrome 在本地检查移动视口下的加载、动作、触摸、换人、减少动态与销毁。

## 范围

移动端使用正交透明序列和 Canvas 合成。春知意有独立骨骼与专用动作过渡。其余五位的背向步态由三维网格形变生成。六位均有背向步行循环，视角固定。衣裙和发梢由动作曲线驱动。实景下的脚底稳定性还受设备追踪影响。

## 步行动作复核

在本目录执行以下命令。前两步输出独立目录，先检查 16 行 CONTACT 的较小值是否接近零，再将 54–69 帧复制到 web/characters/rear/0。CONTACT 的单位为模型单位的千分之一。第三步直接替换其余五位的步行帧。原始模型保留。

    blender -b --factory-startup -t 4 --python-exit-code 1 -P portrait.py -- render save skip_render
    blender -b --factory-startup -t 4 --python-exit-code 1 -P migrate47.py -- walk --output render/step23 --replace
    blender -b --factory-startup -t 4 --python-exit-code 1 -P rear.py -- 1 2 3 4 5 walk replace
    python rear_review.py
    python check47.py
    python studio.py
    python studio_test.py

打开 output/FlowerStudio.html，可离线切换花灵、步速、飞行、停步和左右手势。最后一步使用 Chrome 和 FFmpeg 录制 output/FlowerStudio.mp4。

### 花灵近影

在 tools/characters 目录下用 Blender 4.5 执行以下脚本。使用已有的本地角色源文件，顺序运行以限制显存占用。

```powershell
blender -b --factory-startup --python-exit-code 1 -P migrate47.py -- front --close --output render/close --span 1 60
foreach ($i in 1..5) { blender -b --factory-startup --python-exit-code 1 -P perform.py -- close $i }
python install_close.py
python check47.py
python atelier.py
```

近景包替换春知意正面待机 60 帧和其他五位各 56 帧，输出 576 × 768。春知意其余动作、所有背面序列继续使用各自的原始分辨率。眼睑细节在春知意的骨骼中制作，其他角色由前端按眼位局部绘制。花灵近影复用导航的动画播放器，预览中的切换只作用于当前窗口。

在项目根目录运行 python tools/pwa.py 刷新离线清单。使用 python tools/standalone.py 生成整包，再将本次测试用副本保存为 output/JinchengAR-close.html。运行 python tools/characters/atelier_test.py --record 可录制六人交互并检查整包入口，依赖 Chrome、Playwright 和 FFmpeg。

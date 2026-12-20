# AR锦城引路 Android

## 演示安装

将 out/JinchengAR-release.apk 传到 Android 手机，用文件管理器点开安装。若系统提示，请仅为本次使用的文件管理器授予安装权限，用后关闭。Android 8.0 及以上系统，推荐使用已更新 Android System WebView 的 Android 12 以上设备。没有相机、定位或 Google Play AR 服务也可在地图中选点，走按地标翻步的路线。

电脑安装可启用手机 USB 调试，接线后在手机上核对并允许此电脑，运行以下命令。若有多个设备，将 SERIAL 换为目标设备序列号。安装结束可关闭 USB 调试。

~~~powershell
adb devices
adb -s SERIAL install -r .\out\JinchengAR-release.apk
adb -s SERIAL shell am start -W cn.jincheng.guide/.MainActivity
~~~

若出现 INSTALL_FAILED_UPDATE_INCOMPATIBLE，检查是否安装过测试签名的同包名应用。请先导出要保留的轨迹和纠错数据，确认后再卸载旧包。卸载会删除本机记录。后续更新使用同一签名并提高 AndroidManifest.xml 的 versionCode。

## 从源码构建

保留 android 与 web 同级目录。使用 Windows x64、PowerShell 7.4 以上、JDK 21（PATH 可执行 javac、java、jar、keytool）和 Android SDK。可从 Android Studio SDK Manager 安装平台 36、Build Tools 36.0.0、Platform Tools，或用已配置的 SDK 命令行工具安装。评估并接受 SDK 许可后，在 android 目录执行以下命令。

~~~powershell
$env:ANDROID_HOME='D:\AndroidSDK'
sdkmanager "platforms;android-36" "build-tools;36.0.0" "platform-tools"
pwsh -File .\build.ps1
~~~

脚本依次采用 ANDROID_HOME、ANDROID_SDK_ROOT 或 D:\AndroidSDK，可用 -Sdk 参数覆盖。使用 aapt2、javac、d8、jar、zipalign 和 apksigner，无需 Gradle。初次构建从 Google Maven 下载 [ARCore 1.50.0 AAR](https://dl.google.com/dl/android/maven2/com/google/ar/core/1.50.0/core-1.50.0.aar)，遵循 [ARCore 附加条款](https://developers.google.com/ar/develop/terms)。缓存位置 .deps/core/core.aar，SHA-256 由脚本校验。SDK、JDK 和该文件就绪后可离线构建。升级 ARCore 时同步核对 AAR 的 Manifest、最低服务版本及依赖。

测试包 out/JinchengAR.apk 使用自动生成的本机测试密钥 ~/.android/jincheng-test.p12，仅供调试。脚本会验证 APK v2/v3 签名、zipalign 对齐，以及 APK 中每个 web 文件的 SHA-256。打包会包含整个 web 目录，切勿在其中存放密钥或私有记录。构建期间请勿改动网页。

## 正式签名及备份

在本次构建的 Windows 用户下运行以下命令。正式 APK 版本为 0.9.1，versionCode 为 3，包名 cn.jincheng.guide。脚本只在本机签名，不会上传或发布。

~~~powershell
pwsh -File .\release.ps1
& "$env:ANDROID_HOME/build-tools/36.0.0/apksigner.bat" verify --verbose --print-certs .\out\JinchengAR-release.apk
Get-FileHash .\out\JinchengAR-release.apk
~~~

正式证书 SHA-256 为 de0481399c97eb6d463c94c834533926d2170320cbbf5cdb3bb15c5599a19ab4。密钥及口令密文位于当前用户目录 .android/jincheng-release 下的 release.p12 和 password.dpapi，仅给该用户文件权限。DPAPI 密文依赖当前 Windows 账户及其密钥，单独复制到其他电脑通常无法使用。请在重装系统前用受控密码管理器分别安全备份证书私钥和口令，勿随工程分发。迁移到其他构建机时可通过受保护环境注入 JINCHENG_KEYSTORE（PKCS12 绝对路径）、JINCHENG_ALIAS（本证书为 jincheng）及 JINCHENG_STOREPASS（密钥与库同口令），再执行 pwsh -File .\build.ps1 -Release。更换密钥无法直接覆盖当前安装。

## 验收和限制

- Android 16 AOSP x86_64 模拟器已安装并冷启动 0.9.0 正式签名包。测试签名构建已实测首页、图书馆、去这里、定位系统弹窗、拒绝后按地标出发、系统返回路线页。无相机的模拟器点击「看前方」仍可继续使用路线。
- 手机端还需复测精确／近似定位、拒绝后从设置授权、相机授权、收后台再返回、文档选择器、数次冷启动和实际步行。没有完成真机或现场验证。
- WebView 只加载 APK 内的 https://appassets.androidplatform.net/index.html 及内部资源，不申请 INTERNET 权限。前台使用定位，退至后台停止订阅。用户导出的坐标、照片可能含个人信息，选择云端文件提供器时文件可能同步。
- 原生 AR 依赖支持设备、已安装兼容 Google Play AR 服务、相机权限和稳定方向传感器。方向为北起顺时针角，定位后加入磁偏角。箭头用于短时、静止核对一次方向，扫描前方有纹理平地形成近距锚点。定位在 AR 页暂停，30 秒后退回（省电时 15 秒），方向失效或跟踪丢失时隐藏箭头。识别的水平面可能是台面，强磁干扰可能导致误指。请先停在安全处，留意地面和车辆，收起手机再走。无服务时返回路线，不会自动安装服务。


## 0.9.1 原生接口和方向条件

- 页面仅使用 https://appassets.androidplatform.net/index.html 与同源 field/index.html。系统返回先调用 window.onJinchengBack()，子页没有消费时返回主页。Android 版的 HTML、脚本和图片均为随包文件。
- Jincheng.startLocation() 和 stopLocation() 控制定位与方向订阅。window.onJincheng(event) 接收 type 为 location、heading、headingLost、weakLocation、power、error、saved 或 arClosed 的消息。位置坐标采用 WGS84，time 为估算 UTC 毫秒时间，accuracy 为米。heading 以度为单位，从正北顺时针计，cameraFacing 为 false 时仅用于地图；headingLost 时必须清空方向。弱定位提示不终止订阅。
- Jincheng.openAR(bearing, distance, label) 参数为朝下一点的真方位角、下一点实际距离（米）和路线标签。开启前要求精确位置授权、定位年龄不超过 10 秒、精度不大于 15 米，下一点距离至少 10 米且至少为精度的两倍。短距箭头只表示方向。AR 坐标与真北至少连续校准 550 毫秒，罗盘不稳、相机跟踪丢失或画面暂停会隐藏箭头。手机移位超过 1.6 米或切后台后退出核对，回到路线重新定位。阈值为保守的试验值，仍需真机与场地验证。
- Jincheng.speak(text) 仅选择系统声明支持离线的中文语音，无合适语音时发出 source 为 speech 的错误，请保留文字引导。Jincheng.stopSpeech() 停止播报，切后台也会停播。Jincheng.lowPower() 查询低电量状态，系统开启省电或未充电且电量不高于 20% 时返回 true。应用前台通过 power 事件的 low 字段通知变化，网页可改用静态角色。
- Jincheng.settings() 打开应用权限管理，selectCharacter(index) 选择核对页同伴，saveJson(text) 通过系统文件选择器导出 JSON。
- 执行 pwsh -File .\test.ps1 跑纯 Java 方向测试，覆盖跨 0 度、定位过期、目标过近、罗盘突变和采样中断。此测试无法替代实机校准。

### 本次回归

Android 16 AOSP 模拟器对 0.9.1 的回归覆盖了以下场景。

- 同签名 0.9.0 升级至 0.9.1，重签后再次覆盖安装并冷启动。最终包 780 份网页文件均通过逐文件校验。
- 使用虚拟后摄的调试包验证相机拒绝后可重试、首次授予权限后持续取景、返回后释放。模拟位置授权后系统 GPS 订阅生效且收到输入。没有用模拟坐标验证现场可达性。
- 通过正式签名构建打开现场验收页并点击返回地图。系统无离线中文语音时显示文字提示。最后一版在模拟断电、12% 电量下显示省电提示。
- 不包含真实户外 GNSS 误差、行走精度、磁干扰、ARCore 平面质量、真实离线语音播放或长期耗电测试。

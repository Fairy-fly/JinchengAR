#Requires -Version 7.4
# Build an isolated debug APK for drawing the six decoded sprites against a neutral background.
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$folder="$PSScriptRoot/../.deps/preview"
$source="$folder/src/main/java/cn/jincheng/guide"
$assets="$folder/assets"
New-Item -Force -ItemType Directory $source,"$assets/characters","$folder/.deps/core","$folder/src/main/res/drawable"|Out-Null
Copy-Item "$PSScriptRoot/../build.ps1" "$folder/"
Copy-Item "$PSScriptRoot/../.deps/core/core.aar" "$folder/.deps/core/"
Copy-Item "$PSScriptRoot/../src/main/res/drawable/flower.xml" "$folder/src/main/res/drawable/"
Copy-Item "$PSScriptRoot/GuidePreview.java" "$source/"
foreach($file in "GuideLayer","GuideMotion","Direction","SpiritFrames","GuideActivity","Compass","PowerWatch","Haptics"){
  Copy-Item "$PSScriptRoot/../src/main/java/cn/jincheng/guide/$file.java" "$source/"
}
Copy-Item -LiteralPath "$PSScriptRoot/../../web/characters/rear" -Destination "$assets/characters/" -Recurse -Force
'<html lang="zh"><title>Rendering fixture</title></html>'|Set-Content "$assets/index.html"
@"
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="cn.jincheng.renderfixture" android:versionCode="1" android:versionName="1">
    <uses-sdk android:minSdkVersion="26" android:targetSdkVersion="36"/>
    <uses-permission android:name="android.permission.CAMERA"/>
    <queries><package android:name="com.google.ar.core"/></queries>
    <application android:theme="@android:style/Theme.Material.Light.NoActionBar" android:label="花灵绘制测试">
        <meta-data android:name="com.google.ar.core" android:value="optional"/>
        <meta-data android:name="com.google.ar.core.min_apk_version" android:value="251150000"/>
        <activity android:name="cn.jincheng.guide.GuideActivity" android:exported="false"/>
        <activity android:name="cn.jincheng.guide.GuidePreview" android:exported="true"/>
    </application>
</manifest>
"@|Set-Content "$folder/src/main/AndroidManifest.xml"
& "$folder/build.ps1" -Assets $assets


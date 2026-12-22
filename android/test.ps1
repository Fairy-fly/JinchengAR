#Requires -Version 7.4
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
Push-Location $PSScriptRoot
try {
    New-Item -Force -ItemType Directory .deps/unit | Out-Null
    javac -encoding UTF-8 -d .deps/unit src/main/java/cn/jincheng/guide/Direction.java src/main/java/cn/jincheng/guide/GuideMotion.java src/main/java/cn/jincheng/guide/GroundTrace.java tests/DirectionTest.java
    java -cp .deps/unit cn.jincheng.guide.DirectionTest
} finally { Pop-Location }


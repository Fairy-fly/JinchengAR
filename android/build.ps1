#Requires -Version 7.4
param([string]$Sdk = ($env:ANDROID_HOME ?? $env:ANDROID_SDK_ROOT ?? 'D:\AndroidSDK'),[string]$Assets = "$PSScriptRoot/../web", [switch]$Release)
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
Push-Location $PSScriptRoot
try {
    $bt="$Sdk/build-tools/36.0.0"
    $platform="$Sdk/platforms/android-36/android.jar"
    if (!(Test-Path "$Assets/index.html")) { throw "Missing web entry $Assets/index.html" }
    $cache="$PSScriptRoot/.deps/core"
    $tmp="$PSScriptRoot/.deps/build-$([Guid]::NewGuid().ToString('N'))"
    $dest="$PSScriptRoot/out"
    New-Item -Force -ItemType Directory $cache,$dest,"$tmp/classes","$tmp/dex","$tmp/gen"|Out-Null
    if (!(Test-Path "$cache/core.aar")) {
        Invoke-WebRequest https://dl.google.com/dl/android/maven2/com/google/ar/core/1.50.0/core-1.50.0.aar -OutFile "$cache/core.aar"
    }
    if ((Get-FileHash "$cache/core.aar").Hash -ne '9F369974332DD9D1B7CF15F6EFC55F098FD7BBF7018FF216ADBBCFE9D77BF96F'){ throw 'Unexpected ARCore SDK hash' }
    [IO.Compression.ZipFile]::ExtractToDirectory("$cache/core.aar",$cache,$true)
    & "$bt/aapt2.exe" compile --dir src/main/res -o "$tmp/app.zip"
    & "$bt/aapt2.exe" compile --dir "$cache/res" -o "$tmp/ar.zip"
    & "$bt/aapt2.exe" link -I $platform --manifest src/main/AndroidManifest.xml --java "$tmp/gen" --extra-packages com.google.ar.core -o "$tmp/base.apk" "$tmp/app.zip" "$tmp/ar.zip"
    $sources=(Get-ChildItem src/main/java,"$tmp/gen" -Filter '*.java' -Recurse).FullName
    javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -classpath "$platform;$cache/classes.jar" -d "$tmp/classes" $sources
    jar cf "$tmp/app.jar" -C "$tmp/classes" .
    & "$bt/d8.bat" --min-api 26 --lib $platform --output "$tmp/dex" "$tmp/app.jar" "$cache/classes.jar"
    Copy-Item "$cache/jni" "$tmp/dex/lib" -Recurse
    Copy-Item -LiteralPath $Assets -Destination "$tmp/dex/assets" -Recurse
    jar uf "$tmp/base.apk" -C "$tmp/dex" .
    & "$bt/zipalign.exe" -P 16 -f 4 "$tmp/base.apk" "$tmp/aligned.apk"
    $key="$HOME/.android/jincheng-test.p12"
    $apk="$dest/JinchengAR.apk"
    $alias='test'
    $pass='pass:android'
    if ($Release) {
        $key=$env:JINCHENG_KEYSTORE
        $alias=$env:JINCHENG_ALIAS
        $pass='env:JINCHENG_STOREPASS'
        $apk="$dest/JinchengAR-release.apk"
        if (!$key -or !$alias -or !$env:JINCHENG_STOREPASS) { throw 'Missing signing environment' }
    } elseif (!(Test-Path $key)) {
        New-Item -Force -ItemType Directory "$HOME/.android"|Out-Null
        keytool -genkeypair -keystore $key -storepass android -alias test -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=Jincheng Android Test"
    }
    $target=$apk
    $apk="$tmp/verified.apk"
    & "$bt/apksigner.bat" sign --v4-signing-enabled false --ks $key --ks-key-alias $alias --ks-pass $pass --out $apk "$tmp/aligned.apk"
    & "$bt/apksigner.bat" verify --verbose $apk
    & "$bt/zipalign.exe" -c -P 16 4 $apk
    $zip=[System.IO.Compression.ZipFile]::OpenRead($apk)
    try {
        $webroot=(Resolve-Path $Assets).Path
        $files=Get-ChildItem -LiteralPath $webroot -File -Recurse
        foreach ($file in $files) {
            $name='assets/'+[IO.Path]::GetRelativePath($webroot,$file.FullName).Replace('\','/')
            $entry=$zip.GetEntry($name)
            if (!$entry -or $entry.Length -ne $file.Length) {throw "Missing or incomplete asset $name"}
            $stream=$entry.Open()
            try {
                if ((Get-FileHash -InputStream $stream).Hash -ne (Get-FileHash -LiteralPath $file.FullName).Hash) { throw "Changed asset $name" }
            } finally {$stream.Dispose()}
        }
        Write-Output "Verified $($files.Count) packaged web files against source."
    } finally {$zip.Dispose()}
    Move-Item -LiteralPath $apk -Destination $target -Force
    Get-FileHash $target|Format-List
    if ((Resolve-Path $tmp).Path.StartsWith("$PSScriptRoot\.deps\build-")) {Remove-Item -LiteralPath $tmp -Force -Recurse}
} finally { Pop-Location }




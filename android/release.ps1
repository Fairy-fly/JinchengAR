#Requires -Version 7.4
#Requires -PSEdition Core
$ErrorActionPreference = 'Stop'
if (!$IsWindows) {throw 'Signing on this machine requires Windows DPAPI'}
$vault="$HOME/.android/jincheng-release"
$env:JINCHENG_KEYSTORE="$vault/release.p12"
$env:JINCHENG_ALIAS='jincheng'
try {
    $secure=Get-Content "$vault/password.dpapi" -Raw | ForEach-Object { ConvertTo-SecureString $_.Trim() }
    $env:JINCHENG_STOREPASS=ConvertFrom-SecureString $secure -AsPlainText
    & "$PSScriptRoot/build.ps1" -Release
} finally {
    Remove-Item Env:JINCHENG_STOREPASS -ErrorAction SilentlyContinue
    Remove-Item Env:JINCHENG_ALIAS,Env:JINCHENG_KEYSTORE -ErrorAction SilentlyContinue
}

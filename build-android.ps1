# build-android.ps1
# Build 37 Shade Android APK.
#
# Usage:
#   .\build-android.ps1
#   .\build-android.ps1 -VersionName 1.2.3
#   .\build-android.ps1 -Debug
#   .\build-android.ps1 -Proxy "127.0.0.1:7897"
#   .\build-android.ps1 -SkipAssets
#   .\build-android.ps1 -NoBump
param(
  [switch]$Release,
  [switch]$Debug,
  [string]$Proxy = "",
  [switch]$SkipAssets,
  [switch]$NoBump,
  [string]$VersionName = "",
  [string]$UploadLog = "upload.md"
)

$ErrorActionPreference = "Stop"
$OutputEncoding = [System.Text.UTF8Encoding]::new()
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()

$AppId = "com.thirtysevenshade.app"
$AppName = "37 Shade"
$ArtifactName = "37-shade"
$DefaultReleaseNote = "修复了已知问题"
$SigningAlias = "37-shade"
$IsReleaseBuild = -not $Debug
if ($env:SHADE_KEYSTORE_PASSWORD) {
  $SigningStorePassword = $env:SHADE_KEYSTORE_PASSWORD
} else {
  $SigningStorePassword = "Thirty-seven"
}
if ($env:SHADE_KEY_PASSWORD) {
  $SigningKeyPassword = $env:SHADE_KEY_PASSWORD
} else {
  $SigningKeyPassword = $SigningStorePassword
}

function Check-Command($cmd) {
  return [bool](Get-Command $cmd -ErrorAction SilentlyContinue)
}

function Require-Command($cmd, $message) {
  if (-not (Check-Command $cmd)) {
    Write-Error $message
    exit 1
  }
}

function Invoke-Step($file, $arguments) {
  & $file @arguments
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

function Ensure-CapacitorConfig {
  $hasConfig = (Test-Path "capacitor.config.ts") -or (Test-Path "capacitor.config.json") -or (Test-Path "capacitor.config.js")
  if ($hasConfig) { return }

  Write-Host "   创建 capacitor.config.ts"
  $config = @"
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: '$AppId',
  appName: '$AppName',
  webDir: 'dist',
};

export default config;
"@
  Set-Content -Path "capacitor.config.ts" -Value $config -NoNewline -Encoding UTF8
}

function Ensure-CapacitorPackages {
  $pkg = Get-Content package.json -Raw | ConvertFrom-Json
  $needInstall = @()

  if (-not ($pkg.dependencies.'@capacitor/core' -or $pkg.devDependencies.'@capacitor/core')) {
    $needInstall += "@capacitor/core"
  }
  if (-not ($pkg.dependencies.'@capacitor/android' -or $pkg.devDependencies.'@capacitor/android')) {
    $needInstall += "@capacitor/android"
  }
  if (-not ($pkg.dependencies.'@capacitor/cli' -or $pkg.devDependencies.'@capacitor/cli')) {
    $needInstall += "@capacitor/cli"
  }

  if ($needInstall.Count -gt 0) {
    Write-Host "   安装 Capacitor 依赖: $($needInstall -join ', ')"
    $installArgs = @("install", "--save-dev") + $needInstall
    Invoke-Step "npm" $installArgs
  }
}

function Ensure-AndroidPlatform {
  $requiredFiles = @(
    "android\gradlew.bat",
    "android\settings.gradle",
    "android\build.gradle",
    "android\app\build.gradle",
    "android\app\src\main\AndroidManifest.xml"
  )
  $missing = $requiredFiles | Where-Object { -not (Test-Path $_) }
  if ($missing.Count -eq 0) {
    Write-Host "[3/8] Android 平台已存在"
    return
  }

  Write-Host "[3/8] Android 平台缺少 Gradle 文件，重新初始化..."
  if (Test-Path "android") {
    $nonBuildFiles = Get-ChildItem -Path "android" -Recurse -File -ErrorAction SilentlyContinue |
      Where-Object { $_.FullName -notmatch '\\android\\(\.gradle|build)\\' }
    if ($nonBuildFiles.Count -gt 0) {
      Write-Error "❌ android 目录不完整且已有文件。请先备份/清理 android 目录后重试。缺失: $($missing -join ', ')"
      exit 1
    }
    Remove-Item -LiteralPath "android" -Recurse -Force
  }

  Invoke-Step "npx" @("cap", "add", "android")
}

function Resolve-AndroidSdkPath {
  $candidates = @()
  if ($env:ANDROID_HOME) { $candidates += $env:ANDROID_HOME }
  if ($env:ANDROID_SDK_ROOT) { $candidates += $env:ANDROID_SDK_ROOT }
  if ($env:LOCALAPPDATA) { $candidates += (Join-Path $env:LOCALAPPDATA "Android\Sdk") }
  if ($env:USERPROFILE) { $candidates += (Join-Path $env:USERPROFILE "AppData\Local\Android\Sdk") }

  foreach ($candidate in $candidates) {
    if ($candidate -and (Test-Path $candidate)) {
      return (Resolve-Path $candidate).Path
    }
  }

  return $null
}

function Ensure-AndroidLocalProperties {
  param([string]$SdkPath)

  $normalized = $SdkPath -replace '\\', '/'
  $content = "sdk.dir=$normalized"
  Set-Content -Path "android\local.properties" -Value $content -NoNewline -Encoding ASCII
}

function Ensure-ReleaseSigning {
  if (-not $IsReleaseBuild) { return }

  $gradleFile = "android\app\build.gradle"
  if (-not (Test-Path $gradleFile)) {
    Write-Error "❌ 未找到 $gradleFile，无法配置 Release 签名"
    exit 1
  }

  $signingDir = "android\app\signing"
  $keystorePath = Join-Path $signingDir "$ArtifactName-release.jks"
  $propertiesPath = Join-Path $signingDir "signing.properties"
  New-Item -ItemType Directory -Force -Path $signingDir | Out-Null

  if (-not (Test-Path $keystorePath)) {
    Write-Host "   生成 Release 签名 keystore: $keystorePath"
    Invoke-Step "keytool" @(
      "-genkeypair",
      "-v",
      "-keystore", $keystorePath,
      "-alias", $SigningAlias,
      "-keyalg", "RSA",
      "-keysize", "2048",
      "-validity", "10000",
      "-storepass", $SigningStorePassword,
      "-keypass", $SigningKeyPassword,
      "-dname", "CN=37 Shade, OU=Development, O=37 Shade, L=Unknown, ST=Unknown, C=CN"
    )
  }

  $escapedStoreFile = "signing/$ArtifactName-release.jks"
  $properties = @"
storeFile=$escapedStoreFile
storePassword=$SigningStorePassword
keyAlias=$SigningAlias
keyPassword=$SigningKeyPassword
"@
  Set-Content -Path $propertiesPath -Value $properties -NoNewline -Encoding UTF8

  $gradle = Get-Content $gradleFile -Raw

  if ($gradle -notmatch 'def\s+releaseSigningProperties\s*=') {
    $prefix = @"
def releaseSigningProperties = new Properties()
def releaseSigningPropertiesFile = rootProject.file("app/signing/signing.properties")
if (releaseSigningPropertiesFile.exists()) {
    releaseSigningPropertiesFile.withInputStream { releaseSigningProperties.load(it) }
}

"@
    $gradle = $prefix + $gradle
  }

  if ($gradle -notmatch 'signingConfigs\s*\{[\s\S]*release\s*\{') {
    $signingBlock = @"

    signingConfigs {
        release {
            storeFile file(releaseSigningProperties['storeFile'])
            storePassword releaseSigningProperties['storePassword']
            keyAlias releaseSigningProperties['keyAlias']
            keyPassword releaseSigningProperties['keyPassword']
        }
    }
"@
    $gradle = [regex]::Replace($gradle, '(android\s*\{)', "`$1$signingBlock", 1)
  }

  $gradle = [regex]::Replace(
    $gradle,
    '(signingConfigs\s*\{\s*release\s*\{\s*)\r?\n\s*signingConfig\s+signingConfigs\.release',
    '$1'
  )

  if ($gradle -match 'buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?signingConfig\s+signingConfigs\.release') {
    Set-Content -Path $gradleFile -Value $gradle -NoNewline -Encoding UTF8
    Write-Host "   Release 签名配置已存在"
    return
  }

  if ($gradle -match 'buildTypes\s*\{[\s\S]*?release\s*\{') {
    $gradle = [regex]::Replace($gradle, '(buildTypes\s*\{[\s\S]*?release\s*\{)', "`$1`r`n            signingConfig signingConfigs.release", 1)
  } elseif ($gradle -match 'buildTypes\s*\{') {
    $releaseBlock = @"

        release {
            signingConfig signingConfigs.release
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
        }
"@
    $gradle = [regex]::Replace($gradle, '(buildTypes\s*\{)', "`$1$releaseBlock", 1)
  } else {
    $buildTypesBlock = @"

    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
        }
    }
"@
    $gradle = [regex]::Replace($gradle, '(android\s*\{)', "`$1$buildTypesBlock", 1)
  }

  Set-Content -Path $gradleFile -Value $gradle -NoNewline -Encoding UTF8
  Write-Host "   Release 自动签名已配置"
}

function Update-Version {
  $gradleFile = "android\app\build.gradle"
  if (-not (Test-Path $gradleFile)) {
    Write-Error "❌ 未找到 $gradleFile，无法设置版本号"
    exit 1
  }

  if ($NoBump) {
    $gradle = Get-Content $gradleFile -Raw
    if ($gradle -match 'versionCode\s+(\d+)') { $code = $matches[1] } else { $code = "?" }
    if ($gradle -match 'versionName\s+"([^"]+)"') { $name = $matches[1] } else { $name = "?" }
    Write-Host "[4.5/8] 跳过版本号自增: versionCode=$code versionName=$name"
    return @{ VersionCode = $code; VersionName = $name }
  }

  $gradle = Get-Content $gradleFile -Raw

  if ($gradle -match 'versionCode\s+(\d+)') {
    $newCode = [int]$matches[1] + 1
    $gradle = [regex]::Replace($gradle, 'versionCode\s+\d+', "versionCode $newCode", 1)
  } else {
    $newCode = 1
    $gradle = [regex]::Replace($gradle, '(defaultConfig\s*\{)', "`$1`r`n        versionCode $newCode", 1)
  }

  if ($gradle -match 'versionName\s+"([^"]+)"') {
    $oldName = $matches[1]
    if ($VersionName) {
      $newName = $VersionName
    } else {
      $parts = @($oldName -split '\.')
      while ($parts.Count -lt 3) { $parts += "0" }
      $patch = 0
      [void][int]::TryParse($parts[2], [ref]$patch)
      $parts[2] = ($patch + 1).ToString()
      $newName = ($parts[0..2]) -join '.'
    }
    $gradle = [regex]::Replace($gradle, 'versionName\s+"[^"]+"', "versionName `"$newName`"", 1)
  } else {
    if ($VersionName) { $newName = $VersionName } else { $newName = "1.0.0" }
    $gradle = [regex]::Replace($gradle, '(defaultConfig\s*\{)', "`$1`r`n        versionName `"$newName`"", 1)
  }

  Set-Content -Path $gradleFile -Value $gradle -NoNewline -Encoding UTF8
  Write-Host "[4.5/8] 版本号已更新: versionCode=$newCode versionName=$newName"
  return @{ VersionCode = $newCode; VersionName = $newName }
}

function Get-ReleaseNote {
  if (-not (Test-Path $UploadLog)) {
    New-Item -ItemType File -Path $UploadLog | Out-Null
  }

  $content = (Get-Content $UploadLog -Raw -ErrorAction SilentlyContinue).Trim()
  if ([string]::IsNullOrWhiteSpace($content)) {
    return $DefaultReleaseNote
  }
  return $content
}

function Write-ReleaseNote {
  param(
    [string]$OutputDir,
    [string]$Note,
    [object]$VersionInfo
  )

  New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null
  $notePath = Join-Path $OutputDir "changelog.md"
  if ($IsReleaseBuild) { $mode = "release" } else { $mode = "debug" }
  $body = @"
# Android $mode 更新日志

- versionCode: $($VersionInfo.VersionCode)
- versionName: $($VersionInfo.VersionName)

$Note
"@
  Set-Content -Path $notePath -Value $body -NoNewline -Encoding UTF8
  return $notePath
}

# 0. JDK 21
$jdk21Candidates = @(
  "$env:JAVA_HOME",
  "C:\Program Files\Eclipse Adoptium\jdk-21*",
  "C:\Program Files\Microsoft\jdk-21*",
  "C:\Program Files\Java\jdk-21*"
) | Where-Object { $_ } | ForEach-Object { Resolve-Path $_ -ErrorAction SilentlyContinue } | Where-Object {
  Test-Path "$_\bin\java.exe"
} | Where-Object {
  $ver = & "$_\bin\java.exe" -version 2>&1 | Select-String "version"
  $ver -match '"21\.'
} | Select-Object -First 1

if ($jdk21Candidates) {
  $env:JAVA_HOME = $jdk21Candidates
  $env:PATH = "$jdk21Candidates\bin;$env:PATH"
  Write-Host "   使用 JDK 21: $jdk21Candidates"
} else {
  $curVer = java -version 2>&1 | Select-String "version" | Out-String
  if ($curVer -notmatch '"21\.') {
    Write-Error "❌ 未找到 JDK 21。安装命令: winget install EclipseAdoptium.Temurin.21.JDK"
    exit 1
  }
}

Write-Host "[1/8] 检查前置依赖..."
Require-Command "node" "❌ 未找到 Node.js"
Require-Command "npm" "❌ 未找到 npm"
Require-Command "npx" "❌ 未找到 npx"
Require-Command "keytool" "❌ 未找到 keytool，请确认 JDK bin 已在 PATH 中"

$javaVer = java -version 2>&1 | Select-String "version" | Out-String
Write-Host "   Java: $($javaVer.Trim())"

$sdkPath = Resolve-AndroidSdkPath
if (-not $sdkPath) {
  Write-Error "❌ 未找到 Android SDK。通常路径: C:\Users\$env:USERNAME\AppData\Local\Android\Sdk"
  exit 1
}
$env:ANDROID_HOME = $sdkPath
$env:ANDROID_SDK_ROOT = $sdkPath
Write-Host "   Android SDK: $sdkPath"

Write-Host "[2/8] 检查 Capacitor..."
Ensure-CapacitorPackages
Ensure-CapacitorConfig

Ensure-AndroidPlatform
Ensure-AndroidLocalProperties -SdkPath $sdkPath

Write-Host "[4/8] 配置 Android 项目..."
Ensure-ReleaseSigning
$versionInfo = Update-Version
$releaseNote = Get-ReleaseNote
Write-Host "   更新日志来源: $UploadLog"

if ($SkipAssets) {
  Write-Host "[5/8] 跳过图标生成（-SkipAssets）"
} elseif (-not (Test-Path "resources\icon.png")) {
  Write-Host "[5/8] 未找到 resources\icon.png，跳过图标生成"
} else {
  Write-Host "[5/8] 生成 Android 图标..."
  Invoke-Step "npx" @("--yes", "@capacitor/assets", "generate", "--android", "--assetPath", "resources")
}

Write-Host "[6/8] 构建 Web 产物..."
Invoke-Step "npm" @("run", "build")

Write-Host "[7/8] 同步到 Android..."
Invoke-Step "npx" @("cap", "sync", "android")

Write-Host "[8/8] Gradle 构建 APK..."
if ($Proxy) {
  $parts = $Proxy -split ":"
  if ($parts.Count -ne 2) {
    Write-Error "❌ -Proxy 格式应为 host:port，例如 127.0.0.1:7897"
    exit 1
  }
  $proxyHost = $parts[0]
  $proxyPort = $parts[1]
  Write-Host "   使用代理: $proxyHost`:$proxyPort"
  $env:GRADLE_OPTS = "-Dhttps.proxyHost=$proxyHost -Dhttps.proxyPort=$proxyPort -Dhttp.proxyHost=$proxyHost -Dhttp.proxyPort=$proxyPort"
} else {
  Write-Host "   不使用代理"
  $env:GRADLE_OPTS = ""
}

Push-Location android
try {
  if ($IsReleaseBuild) {
    Write-Host "   模式: Release（自动签名）"
    Invoke-Step ".\gradlew.bat" @("assembleRelease")
  } else {
    Write-Host "   模式: Debug"
    Invoke-Step ".\gradlew.bat" @("assembleDebug")
  }
} finally {
  Pop-Location
}

if ($IsReleaseBuild) { $buildDir = "android\app\build\outputs\apk\release" } else { $buildDir = "android\app\build\outputs\apk\debug" }
$apk = Get-ChildItem -Path $buildDir -Filter "*.apk" -ErrorAction SilentlyContinue |
  Sort-Object LastWriteTime -Descending |
  Select-Object -First 1

if (-not $apk) {
  Write-Error "❌ 未在预期路径找到 APK: $buildDir\*.apk"
  exit 1
}

if ($IsReleaseBuild) { $modeName = "release" } else { $modeName = "debug" }
$artifactApk = Join-Path $buildDir "$ArtifactName-v$($versionInfo.VersionName)-$($versionInfo.VersionCode)-$modeName.apk"
Copy-Item -LiteralPath $apk.FullName -Destination $artifactApk -Force
$notePath = Write-ReleaseNote -OutputDir $buildDir -Note $releaseNote -VersionInfo $versionInfo

Write-Host ""
Write-Host "========================================="
Write-Host "✅ 打包成功！"
Write-Host "   APK 路径: $((Resolve-Path $artifactApk).Path)"
Write-Host "   更新日志: $((Resolve-Path $notePath).Path)"
Write-Host "========================================="

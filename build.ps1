$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$root='D:\_Ai\motion-dot\.toolchain'
if (Test-Path "$root\jdk-17.0.21.1+2") { $env:JAVA_HOME="$root\jdk-17.0.21.1+2" }
$gradle="$root\gradle-8.11.1\bin\gradle.bat"
if (!(Test-Path $gradle)) { $gradle='gradle' }
& $gradle assembleDebug --console plain --max-workers=3 @args
exit $LASTEXITCODE

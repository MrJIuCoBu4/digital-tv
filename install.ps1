$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$adb = '.\platform-tools\adb.exe'
$tv = '192.168.1.88:5555'
$apk = Get-ChildItem build\outputs\apk\debug -Filter '*.apk' | Select-Object -First 1
if (!$apk) { throw 'APK not built' }
Copy-Item $apk.FullName .\Digital-TV-0.15.0.apk -Force
& $adb connect $tv
& $adb -s $tv install -r $apk.FullName
if ($LASTEXITCODE) {throw 'Install failed'}
& $adb -s $tv shell am start -W -n io.digitaltv.next/.MainActivity
Start-Sleep -Seconds 10
& $adb -s $tv shell dumpsys activity activities | Select-String 'mResumedActivity'
& $adb -s $tv shell dumpsys package io.digitaltv.next | Select-String 'versionName'
& $adb -s $tv shell screencap -p /data/local/tmp/dtv-preview.png
& $adb -s $tv pull /data/local/tmp/dtv-preview.png preview.png





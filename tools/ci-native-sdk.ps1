$ErrorActionPreference = 'Stop'
$vswhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
$install = & $vswhere -latest -property installationPath
if ($LASTEXITCODE -ne 0 -or -not $install) { throw 'Visual Studio not found' }
$dev = Join-Path $install 'Common7\Tools\VsDevCmd.bat'
if (!(Test-Path $dev)) { throw 'VsDevCmd not found' }
$batch = Join-Path $env:RUNNER_TEMP 'seneternal-sdk-build.cmd'
@"
@echo off
call "$dev" -arch=amd64 -host_arch=amd64 -winsdk=10.0.26100.0
if errorlevel 1 exit /b 1
if not "%WindowsSDKVersion%"=="10.0.26100.0\" exit /b 2
echo Selected Windows SDK %WindowsSDKVersion%
where cl
if errorlevel 1 exit /b 3
call npm run tauri -w @seneternal/web -- build -- --locked
exit /b %errorlevel%
"@ | Set-Content -LiteralPath $batch -Encoding ascii
& cmd.exe /d /c $batch
if ($LASTEXITCODE -ne 0) { throw "Native build failed: $LASTEXITCODE" }

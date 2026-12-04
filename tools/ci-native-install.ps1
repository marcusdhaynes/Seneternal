$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$evidence = (Resolve-Path install-evidence).Path
function Run-Installer([string]$exe, [string[]]$arguments) {
  $p = Start-Process -FilePath $exe -ArgumentList $arguments -Wait -PassThru
  if ($p.ExitCode -ne 0) { throw "Installer exited with code $($p.ExitCode)" }
}
function Assert-RealWindow([string]$exe, [string]$label) {
  if (-not (Test-Path -LiteralPath $exe -PathType Leaf)) { throw "Missing installed executable: $exe" }
  $process = Start-Process -FilePath $exe -PassThru -RedirectStandardOutput (Join-Path $evidence "$label.stdout.txt") -RedirectStandardError (Join-Path $evidence "$label.stderr.txt")
  try {
    $found = $false
    for ($i = 0; $i -lt 60; $i++) {
      $process.Refresh()
      if ($process.HasExited) { throw "$label exited before presenting a window ($($process.ExitCode))" }
      if ($process.MainWindowHandle -ne 0 -and $process.MainWindowTitle -match 'Seneternal') { $found = $true; break }
      Start-Sleep -Seconds 1
    }
    if (-not $found) { throw "$label did not present a visible Seneternal window" }
    Start-Sleep -Seconds 5
    $process.Refresh()
    if ($process.HasExited -or $process.MainWindowHandle -eq 0) { throw "$label did not remain running with a window" }
    "PASS: $label installed and running, title=$($process.MainWindowTitle), pid=$($process.Id)" | Tee-Object -FilePath (Join-Path $evidence "$label.result.txt")
  } finally {
    $process.Refresh()
    if (-not $process.HasExited) { Stop-Process -Id $process.Id -Force }
  }
}
$msi = (Resolve-Path bundle/msi/Seneternal_0.1.0_x64_en-US.msi).Path
$log = Join-Path $evidence 'msi-install.log'
Run-Installer 'msiexec.exe' @('/i', ('"' + $msi + '"'), '/qn', '/norestart', '/l*v', ('"' + $log + '"'))
try {
  $roots = @((Join-Path $env:ProgramFiles 'Seneternal'), (Join-Path ${env:ProgramFiles(x86)} 'Seneternal'), (Join-Path $env:LOCALAPPDATA 'Seneternal'), (Join-Path $env:LOCALAPPDATA 'Programs/Seneternal'))
  $candidates = @($roots | Where-Object { Test-Path $_ } | ForEach-Object { Get-ChildItem -LiteralPath $_ -Filter 'seneternal.exe' -Recurse -File })
  if ($candidates.Count -ne 1) { throw "Expected one MSI installed Seneternal executable; found $($candidates.Count)" }
  Assert-RealWindow $candidates[0].FullName 'msi'
} finally {
  Run-Installer 'msiexec.exe' @('/x', ('"' + $msi + '"'), '/qn', '/norestart', '/l*v', ('"' + (Join-Path $evidence 'msi-uninstall.log') + '"'))
}
$nsis = (Resolve-Path bundle/nsis/Seneternal_0.1.0_x64-setup.exe).Path
$root = Join-Path $env:RUNNER_TEMP 'Seneternal-NSIS'
if (Test-Path $root) { throw 'NSIS destination already exists' }
Run-Installer $nsis @('/S', "/D=$root")
$executables = @(Get-ChildItem -LiteralPath $root -Recurse -File -Filter 'seneternal.exe')
if ($executables.Count -ne 1) { throw 'NSIS did not install exactly one Seneternal executable' }
Assert-RealWindow $executables[0].FullName 'nsis'

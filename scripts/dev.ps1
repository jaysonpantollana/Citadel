# Citadel dev-server lifecycle: Start (detached) / Stop / Status / autostart task.
# Start launches scripts/dev-supervisor.mjs via WMI Win32_Process.Create so the
# supervisor is parented to the WMI service - it survives this terminal,
# VS Code, and OpenCode closing. The supervisor auto-restarts Vite on crash.
param(
  [ValidateSet("Start", "Stop", "Status", "InstallAutostart", "UninstallAutostart")]
  [string]$Action = "Status"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$logs = Join-Path $root ".logs"
$pidFile = Join-Path $logs "supervisor.pid"
$stopFile = Join-Path $logs "dev.stop"
$logFile = Join-Path $logs "dev.log"
$taskName = "CitadelDevServer"
$Url = "http://localhost:3002/"
# Health checks use 127.0.0.1: Vite binds 0.0.0.0 (IPv4 only) and PS 5.1's
# Invoke-WebRequest can stall resolving localhost to ::1 first.
$HealthUrl = "http://127.0.0.1:3002/"

function Get-SupInfo {
  try { return Get-Content $pidFile -Raw | ConvertFrom-Json } catch { return $null }
}
function Test-Alive([int]$Id) {
  if ($Id -le 0) { return $false }
  return [bool](Get-Process -Id $Id -ErrorAction SilentlyContinue)
}
function Test-Http {
  $sw = [Diagnostics.Stopwatch]::StartNew()
  try {
    $r = Invoke-WebRequest -Uri $HealthUrl -UseBasicParsing -TimeoutSec 3
    return @{ Ok = ($r.StatusCode -eq 200); Ms = $sw.ElapsedMilliseconds; Code = $r.StatusCode }
  } catch { return @{ Ok = $false; Ms = $sw.ElapsedMilliseconds; Code = 0 } }
}
function Wait-Http([int]$Seconds) {
  $deadline = (Get-Date).AddSeconds($Seconds)
  while ((Get-Date) -lt $deadline) {
    if ((Test-Http).Ok) { return $true }
    Start-Sleep -Milliseconds 500
  }
  return $false
}

switch ($Action) {
  "Status" {
    $info = Get-SupInfo
    $supAlive = $info -and (Test-Alive $info.supervisor)
    $childAlive = $info -and (Test-Alive $info.child)
    $http = Test-Http
    $task = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
    $supText = if ($supAlive) { "running pid=" + $info.supervisor } else { "not running" }
    if ($childAlive) { $childText = "running pid=" + $info.child }
    elseif ($info) { $childText = "down (restarting?)" } else { $childText = "unknown (no pidfile)" }
    $httpText = if ($http.Ok) { "200 in $($http.Ms)ms" } else { "DOWN" }
    $taskText = if ($task) { "scheduled task '$taskName' installed (runs at logon)" } else { "not installed (scripts/dev.ps1 -Action InstallAutostart)" }
    Write-Host "supervisor : $supText"
    Write-Host "vite child : $childText"
    Write-Host "http       : $httpText  $Url"
    Write-Host "autostart  : $taskText"
    Write-Host "log        : $logFile"
    if (-not $http.Ok) { exit 1 }
  }
  "Start" {
    $info = Get-SupInfo
    if ($info -and (Test-Alive $info.supervisor)) {
      if (Wait-Http 25) { Write-Host "already running (supervisor pid=$($info.supervisor)) - $Url"; break }
      throw "supervisor pid=$($info.supervisor) is alive but $Url never came up; see $logFile"
    }
    New-Item -ItemType Directory -Force -Path $logs | Out-Null
    Remove-Item $stopFile -Force -ErrorAction SilentlyContinue
    $node = (Get-Command node -ErrorAction Stop).Source
    $supervisor = Join-Path $PSScriptRoot "dev-supervisor.mjs"
    $cmdLine = "`"$node`" `"$supervisor`""
    $created = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $cmdLine; CurrentDirectory = $root }
    if ($created.ReturnValue -ne 0) { throw "WMI Win32_Process.Create failed, ReturnValue=$($created.ReturnValue)" }
    Write-Host "detached supervisor launching (pid=$($created.ProcessId)), waiting for $Url ..."
    if (-not (Wait-Http 30)) { throw "server did not come up within 30s; see log: $logFile" }
    $info = Get-SupInfo
    Write-Host "READY $Url (supervisor pid=$($info.supervisor), vite pid=$($info.child))"
    Write-Host "log: $logFile - stop with: npm run dev:stop"
  }
  "Stop" {
    $info = Get-SupInfo
    if (-not $info) {
      $http = Test-Http
      if ($http.Ok) { Write-Host "no supervisor pidfile, but $Url is responding - an unmanaged 'npm run dev' owns the port; left untouched." }
      else { Write-Host "nothing to stop (no supervisor, port down)" }
      break
    }
    New-Item -ItemType Directory -Force -Path $logs | Out-Null
    New-Item -ItemType File -Force -Path $stopFile | Out-Null
    # Graceful first: the supervisor polls the stopfile, kills Vite, exits itself.
    $deadline = (Get-Date).AddSeconds(8)
    while ((Get-Date) -lt $deadline -and ((Test-Alive $info.supervisor) -or (Test-Alive $info.child))) { Start-Sleep -Milliseconds 300 }
    if (Test-Alive $info.supervisor) {
      $prev = $ErrorActionPreference; $ErrorActionPreference = "Continue"
      & taskkill /PID $info.supervisor /T /F 2>$null | Out-Null
      $ErrorActionPreference = $prev
    }
    if (Test-Alive $info.child) { Stop-Process -Id $info.child -Force -ErrorAction SilentlyContinue }
    Remove-Item $stopFile, $pidFile -Force -ErrorAction SilentlyContinue
    if (-not (Wait-Http 2)) { Write-Host "stopped - supervisor and vite are down, port 3002 free" }
    else { Write-Host "stopped supervisor, but $Url still responds (another instance owns the port)" }
  }
  "InstallAutostart" {
    # Per-user logon task via the ScheduledTask cmdlets - schtasks /Create
    # needs elevation on this machine ("Access is denied"), these do not.
    $thisScript = Join-Path $PSScriptRoot "dev.ps1"
    $schedAction = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$thisScript`" -Action Start"
    $trigger = New-ScheduledTaskTrigger -AtLogOn -User "$env:COMPUTERNAME\$env:USERNAME"
    Register-ScheduledTask -TaskName $taskName -Action $schedAction -Trigger $trigger -Description "Citadel Vite dev server supervisor (port 3002) - scripts/dev.ps1" -Force | Out-Null
    $q = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
    if (-not $q) { throw "scheduled task '$taskName' was not created" }
    Write-Host "autostart installed: '$taskName' runs dev.ps1 -Action Start at every logon."
    Write-Host "remove with: scripts/dev.ps1 -Action UninstallAutostart"
  }
  "UninstallAutostart" {
    Unregister-ScheduledTask -TaskName $taskName -Confirm:$false -ErrorAction SilentlyContinue
    Write-Host "autostart task '$taskName' removed (running server left as-is; stop it with -Action Stop)"
  }
}

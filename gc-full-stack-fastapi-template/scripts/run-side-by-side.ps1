<#
.SYNOPSIS
  Run the upstream REST template ("before") and this Graftcode migration ("after") side by side
  on one shared Postgres (Windows PowerShell).

    before: upstream FastAPI REST backend  http://localhost:8000  (Swagger /docs)
            upstream React frontend        http://localhost:5173  -> :8000
    after:  Graftcode Gateway backend      ws://localhost:9180/ws (gg Vision http://localhost:9180)
            migrated React frontend        http://localhost:5174  -> :9180

  Both backends get the Postgres / SECRET_KEY / FIRST_SUPERUSER / SMTP settings from this folder's
  .env, so they share the database and the admin@example.com account.

.EXAMPLE
  .\scripts\run-side-by-side.ps1 -UpstreamDir C:\src\full-stack-fastapi-template -GgBin C:\tools\gg\bin\gg.exe
  .\scripts\run-side-by-side.ps1 -Stop
#>
[CmdletBinding()]
param(
  # Upstream checkout. Default: clone fastapi/full-stack-fastapi-template into .upstream\ (git-ignored)
  # and check out the commit pinned in UPSTREAM.sha.
  [string]$UpstreamDir,
  # gg.exe (default: $env:GG_BIN, gg on PATH, ~\.grft\bin\gg.exe)
  [string]$GgBin,
  # Stop everything this script started (processes from the PID file; db/mailpit only if it started them).
  [switch]$Stop,
  [int]$TimeoutSec = 180
)
$ErrorActionPreference = 'Stop'
$Root     = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$StateDir = Join-Path $Root '.side-by-side'
$State    = Join-Path $StateDir 'state.json'
$Ports    = 8000, 5173, 9180, 9181, 5174

function Get-Listeners([int[]]$p) {
  @(Get-NetTCPConnection -State Listen -LocalPort $p -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty OwningProcess -Unique | Where-Object { $_ -gt 4 })
}
function Stop-Tree([int]$procId) {
  if (Get-Process -Id $procId -ErrorAction SilentlyContinue) {
    try { & taskkill.exe /T /F /PID $procId 2>&1 | Out-Null } catch { }   # child may already be gone
  }
}

# ------------------------------------------------------------------ -Stop
if ($Stop) {
  if (-not (Test-Path $State)) { Write-Host 'Nothing to stop (no .side-by-side\state.json).'; return }
  $s = Get-Content $State -Raw | ConvertFrom-Json
  foreach ($p in $s.processes) { Write-Host "Stopping $($p.name) (pid $($p.pid))"; Stop-Tree $p.pid }
  foreach ($procId in $s.listeners) { Stop-Tree $procId }   # listener PIDs recorded at start (e.g. python under gg)
  if ($s.startedCompose) {
    Write-Host 'Stopping db + mailpit (started by this script)'
    Push-Location $Root; try { docker compose stop db mailpit | Out-Null } finally { Pop-Location }
  }
  Start-Sleep -Seconds 1
  $left = Get-NetTCPConnection -State Listen -LocalPort $Ports -ErrorAction SilentlyContinue
  if ($left) { Write-Warning ("Still listening: " + (($left | ForEach-Object { "$($_.LocalPort)/pid $($_.OwningProcess)" }) -join ', ')) }
  else { Write-Host "Ports $($Ports -join ', ') are free." }
  Remove-Item $State -Force
  return
}

# ------------------------------------------------------------------ start
if (Test-Path $State) { throw "Already running (state in $State). Run with -Stop first." }
$busy = Get-NetTCPConnection -State Listen -LocalPort $Ports -ErrorAction SilentlyContinue
if ($busy) { throw ("Ports in use: " + (($busy | ForEach-Object LocalPort | Sort-Object -Unique) -join ', ')) }
New-Item -ItemType Directory -Force $StateDir | Out-Null
$Logs = Join-Path $StateDir 'logs'; New-Item -ItemType Directory -Force $Logs | Out-Null

# gg
if (-not $GgBin) { $GgBin = $env:GG_BIN }
if (-not $GgBin) {
  $cmd = Get-Command gg -ErrorAction SilentlyContinue
  if ($cmd) { $GgBin = $cmd.Source } elseif (Test-Path "$env:USERPROFILE\.grft\bin\gg.exe") { $GgBin = "$env:USERPROFILE\.grft\bin\gg.exe" }
}
if (-not $GgBin -or -not (Test-Path $GgBin)) { throw 'gg not found: pass -GgBin <path\to\gg.exe> (gg 1.5.5) or set GG_BIN.' }

# upstream checkout
$Sha = (Get-Content (Join-Path $Root 'UPSTREAM.sha') -Raw).Trim()
if (-not $UpstreamDir) {
  $UpstreamDir = Join-Path $Root '.upstream\full-stack-fastapi-template'
  if (-not (Test-Path (Join-Path $UpstreamDir 'backend\app\main.py'))) {
    Write-Host "Cloning upstream @ $Sha into $UpstreamDir"
    git clone --quiet https://github.com/fastapi/full-stack-fastapi-template.git $UpstreamDir
    if ($LASTEXITCODE) { throw 'git clone failed' }
    git -C $UpstreamDir -c advice.detachedHead=false checkout --quiet $Sha
    if ($LASTEXITCODE) { throw "git checkout $Sha failed" }
  }
}
$UpstreamDir = (Resolve-Path $UpstreamDir).Path
if (-not (Test-Path (Join-Path $UpstreamDir 'backend\app\main.py'))) { throw "$UpstreamDir is not a full-stack-fastapi-template checkout" }
$head = (git -C $UpstreamDir rev-parse HEAD 2>$null)
if ($head -and $head.Trim() -ne $Sha) { Write-Warning "Upstream checkout is at $head, pinned commit is $Sha." }

# migration .env -> hashtable (values are never printed)
$EnvFile = Join-Path $Root '.env'
if (-not (Test-Path $EnvFile)) { Copy-Item (Join-Path $Root '.env.example') $EnvFile; Write-Host 'Created .env from .env.example.' }
$MigEnv = @{}
foreach ($line in Get-Content $EnvFile) {
  if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$') { $MigEnv[$Matches[1]] = $Matches[2].Trim().Trim('"').Trim("'") }
}

# python deps
$PyDeps = Join-Path $Root '.pydeps'
if (-not (Test-Path (Join-Path $PyDeps 'sqlmodel'))) {
  Write-Host 'Installing migration backend deps into .pydeps'
  python -m pip install --quiet --target $PyDeps -r (Join-Path $Root 'backend\requirements.txt')
  if ($LASTEXITCODE) { throw 'pip install (.pydeps) failed' }
}
$RestDeps = Join-Path $UpstreamDir '.pydeps-rest'
if (-not (Test-Path (Join-Path $RestDeps 'uvicorn')) -or -not (Test-Path (Join-Path $RestDeps 'sentry_sdk'))) {
  Write-Host 'Installing upstream REST deps (fastapi[standard], sentry-sdk) into .pydeps-rest'
  python -m pip install --quiet --target $RestDeps 'fastapi[standard]>=0.141.1,<1.0.0' 'sentry-sdk[fastapi]>=2.70.0,<3.0.0'
  if ($LASTEXITCODE) { throw 'pip install (.pydeps-rest) failed' }
}

# frontend deps (upstream uses bun workspaces; npm reads the same "workspaces" field)
$UpFe = Join-Path $UpstreamDir 'frontend'
if (-not (Test-Path (Join-Path $UpFe 'node_modules\.bin\vite.cmd')) -and -not (Test-Path (Join-Path $UpstreamDir 'node_modules\.bin\vite.cmd'))) {
  Write-Host 'Installing upstream frontend deps'
  Push-Location $UpstreamDir
  try {
    if (Get-Command bun -ErrorAction SilentlyContinue) { bun install } else { npm install --no-audit --no-fund --loglevel=error }
    if ($LASTEXITCODE) { throw 'upstream frontend install failed' }
  } finally { Pop-Location }
}

$started = [ordered]@{ upstreamDir = $UpstreamDir; startedCompose = $false; processes = @(); listeners = @() }
function Save-State { $script:started | ConvertTo-Json -Depth 4 | Set-Content -Encoding utf8 $State }
function Start-Bg([string]$name, [string]$file, [string[]]$argv, [string]$cwd, [hashtable]$envs) {
  $saved = @{}
  foreach ($k in $envs.Keys) { $saved[$k] = [Environment]::GetEnvironmentVariable($k); [Environment]::SetEnvironmentVariable($k, $envs[$k]) }
  try {
    $sp = @{ FilePath = $file; ArgumentList = $argv; WorkingDirectory = $cwd; WindowStyle = 'Hidden'; PassThru = $true
             RedirectStandardOutput = (Join-Path $Logs "$name.out.log"); RedirectStandardError = (Join-Path $Logs "$name.err.log") }
    $p = Start-Process @sp
  } finally { foreach ($k in $saved.Keys) { [Environment]::SetEnvironmentVariable($k, $saved[$k]) } }
  $script:started.processes += [ordered]@{ name = $name; pid = $p.Id }
  Save-State
  Write-Host "Started $name (pid $($p.Id)), logs: .side-by-side\logs\$name.*.log"
}
function Wait-Port([int]$port, [string]$name) {
  $deadline = (Get-Date).AddSeconds($TimeoutSec)
  while (-not (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue)) {
    if ((Get-Date) -gt $deadline) { throw "$name did not open port $port within $TimeoutSec s (see .side-by-side\logs). Run -Stop to clean up." }
    Start-Sleep -Milliseconds 500
  }
  $script:started.listeners = @(@($script:started.listeners) + (Get-Listeners @($port)) | Select-Object -Unique)
  Save-State
}

try {
  # 1. shared Postgres + Mailpit
  Push-Location $Root
  try {
    $running = @(docker compose ps --status running --services 2>$null)
    if (-not ($running -contains 'db' -and $running -contains 'mailpit')) {
      Write-Host 'Starting db + mailpit (docker compose)'
      docker compose up -d --wait db mailpit
      if ($LASTEXITCODE) { throw 'docker compose up db mailpit failed' }
      $started.startedCompose = $true; Save-State
    }
  } finally { Pop-Location }

  # 2. migrations + first superuser (same schema for both backends)
  & (Join-Path $Root 'backend\scripts\prestart.ps1')

  # 3. before: upstream REST backend on :8000 (CORS = FRONTEND_HOST = :5173)
  $restEnv = @{}
  foreach ($k in $MigEnv.Keys) { $restEnv[$k] = $MigEnv[$k] }
  $restEnv['FRONTEND_HOST'] = 'http://localhost:5173'
  $restEnv['PYTHONPATH'] = "$RestDeps;$PyDeps;$(Join-Path $UpstreamDir 'backend')"
  Start-Bg 'upstream-backend' 'python' @('-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', '8000') (Join-Path $UpstreamDir 'backend') $restEnv

  # 4. after: gg backend on :9180 (CORS = :5174)
  $ggScript = Join-Path $Root 'backend\scripts\run-gg-backend.ps1'
  Start-Bg 'graft-backend' 'powershell.exe' @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$ggScript`"") $Root @{ GG_BIN = $GgBin; FRONTEND_HOST = 'http://localhost:5174' }

  # 5. before: upstream frontend on :5173 (VITE_API_URL = http://localhost:8000, as in upstream frontend/.env)
  Start-Bg 'upstream-frontend' 'cmd.exe' @('/c', 'npm run dev -- --port 5173 --strictPort') $UpFe @{ VITE_API_URL = 'http://localhost:8000' }

  Wait-Port 8000 'upstream backend'
  Wait-Port 5173 'upstream frontend'
  Wait-Port 9180 'gg backend'

  # 6. after: graft client package from the running gateway, then the migrated frontend on :5174
  $Fe = Join-Path $Root 'frontend'
  # npm >= 12 defaults to allow-remote=none; the graft package is a remote tarball from grft.dev
  if (-not $env:GRAFT_ALLOW_REMOTE -and [int]((npm -v) -split '\.')[0] -ge 12) { $env:GRAFT_ALLOW_REMOTE = '1' }
  Push-Location $Fe
  try { node scripts/setup-graft.mjs; if ($LASTEXITCODE) { throw 'npm run setup (graft client) failed' } } finally { Pop-Location }
  Start-Bg 'graft-frontend' 'cmd.exe' @('/c', 'npm run dev -- --port 5174 --strictPort') $Fe @{ VITE_GRAFT_HOST = 'ws://localhost:9180/ws' }
  Wait-Port 5174 'migrated frontend'
  Wait-Port 9181 'gg http'
} catch {
  Write-Warning "Start failed: $_"
  Write-Warning 'Cleaning up what was started...'
  & $PSCommandPath -Stop
  throw
}

Write-Host ''
Write-Host 'Side by side (login admin@example.com / FIRST_SUPERUSER_PASSWORD from .env, default changethis):'
Write-Host '  BEFORE  frontend http://localhost:5173   REST API http://localhost:8000   Swagger http://localhost:8000/docs'
Write-Host '  AFTER   frontend http://localhost:5174   gg ws://localhost:9180/ws        gg Vision http://localhost:9180'
Write-Host '  Mail    http://localhost:8025'
Write-Host 'Stop everything: .\scripts\run-side-by-side.ps1 -Stop'

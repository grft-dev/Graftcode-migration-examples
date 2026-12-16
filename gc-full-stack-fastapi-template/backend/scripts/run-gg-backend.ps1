# Host the migrated backend (backend/graft_api.py) in Graftcode Gateway - Windows.
#   $env:GG_BIN        path to gg.exe (default: gg on PATH, then ~\.grft\bin\gg.exe)
#   $env:GG_PORT       WebSocket/Vision port (default 9180)   $env:GG_HTTP_PORT (9181)
#   $env:GRAFTCODE_PROJECT_KEY / GC_PROJECT_KEY  optional stable registry (never printed)
# PrivateService (unauthenticated user creation for the Playwright tests) is only
# hosted when FASTAPI_ENV=development - same rule as upstream app/api/main.py.
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '_env.ps1')

$Gg = $env:GG_BIN
if (-not $Gg) {
  $cmd = Get-Command gg -ErrorAction SilentlyContinue
  if ($cmd) { $Gg = $cmd.Source }
  elseif (Test-Path "$env:USERPROFILE\.grft\bin\gg.exe") { $Gg = "$env:USERPROFILE\.grft\bin\gg.exe" }
  else { throw "gg not found. Install it (iwr https://grft.dev/get | iex) or set GG_BIN." }
}
# Troubleshooting: a stale hypertube-python-sdk in the per-user site-packages (%APPDATA%\Python\...)
# shadows the runtime bundled with gg; versions before 3.2.4 drop request headers for graftcode-context 1.1.0
# (Authorization never reaches RequestContext -> "401: Not authenticated"). Upgrade it:
#   python -m pip install --user -U hypertube-python-sdk
$Port     = if ($env:GG_PORT) { $env:GG_PORT } else { '9180' }
$HttpPort = if ($env:GG_HTTP_PORT) { $env:GG_HTTP_PORT } else { '9181' }
$Cors     = if ($env:FRONTEND_HOST) { $env:FRONTEND_HOST } else { 'http://localhost:5173' }
$Verb     = if ($env:GG_VERBOSITY) { $env:GG_VERBOSITY } else { 'info' }
# DTO dataclasses must be listed in --types too, otherwise the IDL references
# undefined types and grft.dev package generation fails (HTTP 500).
$Types = 'graft_api.LoginService,graft_api.UsersService,graft_api.ItemsService,graft_api.UtilsService,graft_api.Token,graft_api.Message,graft_api.UserPublic,graft_api.UsersPublic,graft_api.ItemPublic,graft_api.ItemsPublic'
if ($env:FASTAPI_ENV -eq 'development') { $Types += ',graft_api.PrivateService' }

$GgArgs = @('--modules', $BackendDir, '--runtime', 'python', '--port', $Port, '--httpPort', $HttpPort,
            '--types', $Types, '--corsAllowedOrigins', $Cors, '--verbosity', $Verb)
$ProjectKey = if ($env:GRAFTCODE_PROJECT_KEY) { $env:GRAFTCODE_PROJECT_KEY } else { $env:GC_PROJECT_KEY }
if ($ProjectKey) { $GgArgs += @('--projectKey', $ProjectKey); Write-Host 'Using Project Key from env (value not printed).' }

Write-Host "Hosting graft_api ($Types) via $Gg on ws://localhost:$Port/ws"
Push-Location $BackendDir
try { & $Gg @GgArgs; exit $LASTEXITCODE } finally { Pop-Location }

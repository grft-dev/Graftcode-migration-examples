# Host ItemReceiver (Python) under Graftcode Gateway (gg) - Windows / PowerShell.
# Same behaviour as run-gg-items.sh.
#   $env:GG_BIN           path to gg.exe (default: gg on PATH, then ~\.grft\bin\gg.exe)
#   $env:GRAFTCODE_PROJECT_KEY / $env:GC_PROJECT_KEY  optional stable project feed (never printed)
#   $env:GG_PORT (9080), $env:GG_HTTP_PORT (9081), $env:GG_VERBOSITY (info)
#   $env:GG_EXPOSE_RESET=1  also expose reset_store (unauthenticated wipe; local demo only)
$ErrorActionPreference = 'Stop'

$Root   = Split-Path -Parent $PSScriptRoot
$Module = Join-Path $Root 'ItemReceiver'
if (-not (Test-Path (Join-Path $Module 'pyproject.toml'))) { throw "Missing $Module\pyproject.toml" }

$Gg = $env:GG_BIN
if (-not $Gg) {
  $cmd = Get-Command gg -ErrorAction SilentlyContinue
  if ($cmd) { $Gg = $cmd.Source }
  elseif (Test-Path "$env:USERPROFILE\.grft\bin\gg.exe") { $Gg = "$env:USERPROFILE\.grft\bin\gg.exe" }
  else { throw "gg not found. Install it (iwr https://grft.dev/get | iex) or set GG_BIN." }
}

$Port     = if ($env:GG_PORT) { $env:GG_PORT } else { '9080' }
$HttpPort = if ($env:GG_HTTP_PORT) { $env:GG_HTTP_PORT } else { '9081' }
$Verb     = if ($env:GG_VERBOSITY) { $env:GG_VERBOSITY } else { 'info' }
$Methods  = 'ping,list_items_json,get_item_json,create_item,update_item,delete_item,count_items'
if ($env:GG_EXPOSE_RESET -eq '1') {
  $Methods += ',reset_store'
  Write-Warning 'reset_store exposed (unauthenticated data wipe) - local demo only.'
}

$GgArgs = @('--modules', $Module, '--runtime', 'python', '--port', $Port, '--httpPort', $HttpPort,
            '--types', 'item_receiver.ItemReceiver', '--methods', $Methods, '--verbosity', $Verb)

$ProjectKey = if ($env:GRAFTCODE_PROJECT_KEY) { $env:GRAFTCODE_PROJECT_KEY } else { $env:GC_PROJECT_KEY }
if ($ProjectKey) { $GgArgs += @('--projectKey', $ProjectKey); Write-Host 'Using Project Key from env (value not printed).' }
else { Write-Host 'No Project Key set - free registry id changes on every Gateway restart (re-run npm run setup).' }

Write-Host "Hosting ItemReceiver (Python) via $Gg on :$Port"
& $Gg @GgArgs
exit $LASTEXITCODE

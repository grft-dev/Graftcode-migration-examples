# Shared helper for the PowerShell scripts: load ../../.env (template root) into
# the process environment (existing env vars win) and set PYTHONPATH.
$TemplateRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$BackendDir   = Join-Path $TemplateRoot 'backend'
$EnvFile      = Join-Path $TemplateRoot '.env'
if (-not (Test-Path $EnvFile)) {
  Copy-Item (Join-Path $TemplateRoot '.env.example') $EnvFile
  Write-Host "Created .env from .env.example (local demo defaults)."
}
foreach ($line in Get-Content $EnvFile) {
  if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$') {
    $k = $Matches[1]; $v = $Matches[2].Trim().Trim('"').Trim("'")
    if (-not [Environment]::GetEnvironmentVariable($k)) { [Environment]::SetEnvironmentVariable($k, $v) }
  }
}
$PyDeps = Join-Path $TemplateRoot '.pydeps'
$paths = @($BackendDir)
if (Test-Path $PyDeps) { $paths = @($PyDeps) + $paths }
$env:PYTHONPATH = ($paths -join ';')

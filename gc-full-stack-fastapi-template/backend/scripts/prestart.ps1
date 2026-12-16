# Windows equivalent of prestart.sh: run Alembic migrations + create the first superuser.
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '_env.ps1')
Push-Location $BackendDir
try {
  python -m alembic upgrade head
  if ($LASTEXITCODE) { throw "alembic failed ($LASTEXITCODE)" }
  python app/initial_data.py
  if ($LASTEXITCODE) { throw "initial_data failed ($LASTEXITCODE)" }
} finally { Pop-Location }

# Optional clean-machine bootstrap for the Windows x64 portable binaries.
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
$root=[System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
if($root -ne 'D:\ToolGuard'){throw 'Use D:\ToolGuard\app\scripts for this project.'}
$local=Join-Path $root 'local'
foreach ($part in 'database','mail','cache','uploads','backups','logs','temporary','reports'){
  New-Item -ItemType Directory -Path (Join-Path $local $part) -Force | Out-Null
}
$env:TMP=$env:TEMP=Join-Path $local 'temporary'
function Get-ToolGuardArchive([string]$url,[string]$name,[string]$sha) {
  $file=Join-Path $local ('cache\'+$name+'.zip')
  if (!(Test-Path -LiteralPath $file)) {
    Invoke-WebRequest -Uri $url -OutFile $file
  }
  if ((Get-FileHash -Algorithm SHA256 -LiteralPath $file).Hash -ne $sha) {
    throw 'Unexpected archive checksum. Check the pinned release before continuing.'
  }
  return $file
}
$pg=Join-Path $local 'PostgreSQL'
if (!(Test-Path -LiteralPath $pg)) {
  $archive=Get-ToolGuardArchive 'https://get.enterprisedb.com/postgresql/postgresql-18.7-4-windows-x64-binaries.zip' 'postgresql-18.7-4' 'C9BF7CEC5FC3943BD89A3212DB22D23394B1B14FA021432395BD1CBD05E77347'
  New-Item -ItemType Directory -Path $pg | Out-Null
  tar.exe -xf $archive -C $pg --strip-components=1
  if($LASTEXITCODE -ne 0){throw 'PostgreSQL extraction failed.'}
}
$mail=Join-Path $local 'mail\bin'
if (!(Test-Path -LiteralPath $mail)) {
  $archive=Get-ToolGuardArchive 'https://github.com/axllent/mailpit/releases/download/v1.35.1/mailpit-windows-amd64.zip' 'mailpit-v1.35.1' '9d2c3cff5066130b4ec441a6d4e8bc53bc291ad9eaaab640ae120f912d708d27'
  Expand-Archive -LiteralPath $archive -DestinationPath $mail
}
foreach($binary in 'PostgreSQL\bin\pg_ctl.exe','PostgreSQL\bin\psql.exe','PostgreSQL\bin\pg_dump.exe','mail\bin\mailpit.exe'){
  if (!(Test-Path -LiteralPath (Join-Path $local $binary))){ throw 'A required executable is missing from an existing directory. Check DATABASE-SETUP.md.' }
}
Write-Output 'ToolGuard portable dependencies are present on D:.'


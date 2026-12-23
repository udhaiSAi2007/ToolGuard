# Scope this to the project-owned secrets and private storage.
$ErrorActionPreference = 'Stop'
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
if ($root -ne 'D:\ToolGuard') { throw 'Check the ToolGuard location before changing permissions.' }
$sid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
foreach ($part in 'app\.env','local\postgres-admin.secret','local\database','local\mail','local\uploads','local\logs','local\backups') {
  $target = Get-Item -LiteralPath (Join-Path $root $part) -Force
  if ($target.LinkType) { throw 'Private data location cannot be a link.' }
  $access = if ($target.PSIsContainer) { '(OI)(CI)(F)' } else { '(F)' }
  icacls.exe $target.FullName /inheritance:r /grant:r ("*"+$sid+":"+$access) ("*S-1-5-18:"+$access) ("*S-1-5-32-544:"+$access)
  if ($LASTEXITCODE -ne 0) { throw 'Could not set private permissions.' }
}

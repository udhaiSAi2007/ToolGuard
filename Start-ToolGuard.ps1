param([switch]$Full)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$env:TEMP = $env:TMP = 'D:\ToolGuard\local\temporary'
$env:NEXT_TELEMETRY_DISABLED = '1'
if ($Full) { npm.cmd run dev } else { npm.cmd run dev:demo }

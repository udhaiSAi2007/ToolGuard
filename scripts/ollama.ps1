$ErrorActionPreference='Stop'
# Prefer built-in modules from this shell when launched inside PowerShell 7.
$env:PSModulePath=(Join-Path $PSHOME 'Modules')+';'+$env:PSModulePath
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\local\ollama'))
if ($root -ine 'D:\ToolGuard\local\ollama'){throw 'Expected the existing ToolGuard directory.'}
$binary=Join-Path $root 'ollama.exe'
$signature=Get-AuthenticodeSignature -LiteralPath $binary
if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch '^CN=Ollama Inc\.') {throw 'Verify the signed Ollama executable.'}
$port=11434
$errLog="D:\ToolGuard\local\logs\ollama-$port.log"
$listeners=@(netstat.exe -ano -p TCP | Select-String "^\s*TCP\s+\S+:$port\s+\S+\s+LISTENING\s+(\d+)")
if ($listeners | Where-Object { $_.Line -notmatch "^\s*TCP\s+127\.0\.0\.1:$port\s+" }) {throw 'Port 11434 is not restricted to the project loopback address.'}
$listener=$listeners | Select-Object -First 1
if($listener){
  $process=Get-Process -Id ([int]$listener.Matches[0].Groups[1].Value)
  if ($process.Path -ine $binary){throw 'Another Ollama service is active. Use Quit Ollama in the tray before starting the project runtime.'}
  if (!(Select-String -LiteralPath $errLog -Pattern 'cloud disabled.*true|OLLAMA_NO_CLOUD:true' -Quiet)) {throw 'Local-only mode could not be confirmed.'}
  $null=Invoke-RestMethod -Uri "http://127.0.0.1:$port/api/version" -TimeoutSec 10 -MaximumRedirection 0
  Write-Output 'Project Ollama is already running.'
  exit 0
}
$env:OLLAMA_MODELS=Join-Path $root 'models'
$env:OLLAMA_NO_CLOUD='1'
$env:OLLAMA_HOST="127.0.0.1:$port"
$env:OLLAMA_NUM_PARALLEL='1'
$env:OLLAMA_MAX_LOADED_MODELS='1'
$env:OLLAMA_CONTEXT_LENGTH='2048'
$env:OLLAMA_KEEP_ALIVE='90s'
$env:OLLAMA_VULKAN='0'
$env:OLLAMA_DEBUG='0'
$env:HOME=$env:USERPROFILE=Join-Path $root 'home'
$env:TEMP=$env:TMP='D:\ToolGuard\local\temporary'
$stdout="D:\ToolGuard\local\logs\ollama-$port-out.log"
$proc=Start-Process -FilePath $binary -ArgumentList 'serve' -WorkingDirectory $root -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdout -RedirectStandardError $errLog
for($i=0;$i -lt 24;$i++){
  Start-Sleep -Milliseconds 500
  if ($proc.HasExited) {throw 'Ollama stopped during startup. Check local service logs.'}
  if (Select-String -LiteralPath $errLog -Pattern 'cloud disabled[:= ]+true|cloud disabled.*true|OLLAMA_NO_CLOUD:true' -Quiet) {
    $info=Invoke-RestMethod -Uri "http://127.0.0.1:$port/api/version" -TimeoutSec 25 -MaximumRedirection 0
    Write-Output "Ollama $($info.version) ready on 127.0.0.1:$port. Cloud disabled. Models in $env:OLLAMA_MODELS."
    exit 0
  }
}
throw 'Ollama cloud setting could not be verified.'

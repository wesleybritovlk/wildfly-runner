param(
  [switch]$UseBun,
  [switch]$UseGitBash,
  [switch]$Precompiled,
  [string]$BunVersion = "latest"
)
$ErrorActionPreference = "Stop"
$SourceDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$WFHome = Join-Path $env:LOCALAPPDATA "wf"
New-Item -ItemType Directory -Force -Path $WFHome | Out-Null

function Get-BunUrl { param($Version)
  if ($Version -eq "latest") { return "https://github.com/oven-sh/bun/releases/latest/download/bun-windows-x64.zip" }
  return "https://github.com/oven-sh/bun/releases/download/bun-v$Version/bun-windows-x64.zip"
}
function Get-GitUrl { return "https://github.com/git-for-windows/git/releases/latest/download/MinGit-2.44.0-64-bit.zip" }

if ($Precompiled) {
  Write-Host "Modo Precompiled: baixando wf.exe pronto do release..."
  $exeUrl = "https://github.com/wesleybritovlk/wildfly-runner/releases/latest/download/wf.exe"
  Invoke-WebRequest $exeUrl -OutFile (Join-Path $SourceDir "bin/wf.exe")
  Write-Host "wf.exe instalado em bin/wf.exe"
  exit 0
}
if ($UseGitBash -or (-not $UseBun -and -not $Precompiled -and (Test-Path (Join-Path $SourceDir "bin/wf.bash")))) {
  Write-Host "Instalando MinGit portavel para wf bash..."
  $zip = Join-Path $env:TEMP "mingit.zip"
  Invoke-WebRequest (Get-GitUrl) -OutFile $zip
  $dest = Join-Path $WFHome "git"
  Expand-Archive $zip -DestinationPath $dest -Force
  Remove-Item $zip -Force
  Write-Host "MinGit instalado em $dest"
  Write-Host "Use bin/wf.bat ou bin/wf.ps1 — eles detectam automaticamente bash portatil."
  exit 0
}
Write-Host "Instalando Bun portatil..."
$zip = Join-Path $env:TEMP "bun.zip"
Invoke-WebRequest (Get-BunUrl $BunVersion) -OutFile $zip
$dest = Join-Path $WFHome "bun"
if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }
Expand-Archive $zip -DestinationPath $WFHome -Force
# bun zip contains bun-windows-x64/bun.exe -> move
$inner = Join-Path $WFHome "bun-windows-x64"
if (Test-Path $inner) { Move-Item $inner $dest -Force }
Remove-Item $zip -Force
Write-Host "Bun instalado em $dest/bun.exe"
$bunExe = Join-Path $dest "bun.exe"
Write-Host "Compilando wf.exe via bun build --compile..."
& $bunExe build --compile --minify (Join-Path $SourceDir "src/cli.ts") --outfile (Join-Path $SourceDir "bin/wf.exe")
if ($LASTEXITCODE -ne 0) { Write-Error "Falha ao compilar wf.exe"; exit 1 }
Write-Host "wf.exe compilado com sucesso em bin/wf.exe (standalone, pode remover Bun se quiser)"
Write-Host "Instalacao concluida. Teste: bin/wf.bat --help  ou  bin/wf.exe --help"

#!/usr/bin/env pwsh
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$SourceDir = Join-Path $ScriptDir ".."
$exe = Join-Path $ScriptDir "wf.exe"
if (Test-Path $exe) { & $exe @args; exit $LASTEXITCODE }
try { $null = Get-Command bun -ErrorAction Stop; & bun run "$SourceDir/src/cli.ts" @args; exit $LASTEXITCODE } catch {}
$localBun = Join-Path $env:LOCALAPPDATA "wf/bun/bun.exe"
if (Test-Path $localBun) { & $localBun run "$SourceDir/src/cli.ts" @args; exit $LASTEXITCODE }
$localBash = Join-Path $env:LOCALAPPDATA "wf/git/bin/bash.exe"
if (Test-Path $localBash) { & $localBash "$ScriptDir/wf.bash" @args; exit $LASTEXITCODE }
try { $null = Get-Command bash -ErrorAction Stop; & bash "$ScriptDir/wf.bash" @args; exit $LASTEXITCODE } catch {}
Write-Error "wf: bun/bun.exe/bash not found. Run install.ps1 first."
exit 1

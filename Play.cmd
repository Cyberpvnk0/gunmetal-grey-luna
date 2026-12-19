@echo off
setlocal
set "ARENA="
if /i "%~1"=="--lan" set "ARENA=--lan"
cd /d "%~dp0"
echo Open http://127.0.0.1:4196/ in your browser once the server starts.
echo Keep this window open during play. Press Ctrl+C to stop.
where.exe node.exe >nul 2>&1
if not errorlevel 1 (
  node.exe serve.mjs %ARENA%
) else (
  powershell.exe -NoProfile -Command "$runtime = Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' | Sort-Object Version -Descending | Select-Object -First 1; if ($runtime) { $node = Join-Path $runtime.InstallLocation 'dependencies\node\bin\node.exe'; if (Test-Path -LiteralPath $node) { & $node 'serve.mjs' %ARENA%; exit $LASTEXITCODE } }; Write-Host 'Please install Node.js 22.12 or newer.'; exit 1"
)
if errorlevel 1 pause

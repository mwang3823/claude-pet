$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$missing = @()
foreach ($cmd in "node", "npm", "cargo") {
    if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) { $missing += $cmd }
}
if ($missing.Count -gt 0) {
    Write-Host "Missing: $($missing -join ', ')" -ForegroundColor Red
    Write-Host "Install Node.js LTS (https://nodejs.org), Rust (https://rustup.rs) and Visual Studio Build Tools (Desktop development with C++), then reopen PowerShell."
    exit 1
}

npm install
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run app:build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$out = Join-Path $PSScriptRoot "release\ClaudePet-Windows"
if (Test-Path $out) { Remove-Item $out -Recurse -Force }
New-Item -ItemType Directory -Force $out | Out-Null
Copy-Item "src-tauri\target\release\claude-pet.exe" (Join-Path $out "ClaudePet-portable.exe") -Force
Get-ChildItem "src-tauri\target\release\bundle\nsis\*-setup.exe" | Sort-Object LastWriteTime -Descending | Select-Object -First 1 | Copy-Item -Destination (Join-Path $out "ClaudePet-Setup.exe") -Force
Copy-Item "packaging\Update-Windows.bat" $out -Force
Copy-Item "packaging\HUONG-DAN-Windows.txt" (Join-Path $out "HUONG-DAN.txt") -Force
$zip = Join-Path $PSScriptRoot "release\ClaudePet-Windows.zip"
if (Test-Path $zip) { Remove-Item $zip -Force }
Compress-Archive -Path $out -DestinationPath $zip

Write-Host ""
Write-Host "Done -> $out" -ForegroundColor Green
Get-ChildItem $out | Format-Table Name, @{ Label = "MB"; Expression = { [math]::Round($_.Length / 1MB, 1) } }

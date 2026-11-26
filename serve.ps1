# Pulse Heartbeat — local status page
# Usage: powershell -File .\serve.ps1
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$port = if ($env:PORT) { $env:PORT } else { "8787" }
$env:PORT = $port
Write-Host "Pulse Heartbeat → http://127.0.0.1:$port/"
node server.mjs

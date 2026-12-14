$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$indexUrl = 'https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt'
Write-Host 'Checking latest Node.js v22 LTS release...'
$shasums = (Invoke-WebRequest -Uri $indexUrl -UseBasicParsing).Content

$match = [regex]::Match($shasums, '(node-v22\.\d+\.\d+-win-x64\.zip)')
if (-not $match.Success) {
    throw 'Could not find Windows x64 ZIP package in Node.js v22 SHASUMS256.txt'
}

$zipName = $match.Groups[1].Value
$folderName = $zipName -replace '\.zip$', ''
$downloadUrl = "https://nodejs.org/dist/latest-v22.x/$zipName"

$zipPath = Join-Path $env:TEMP $zipName
$extractDir = Join-Path $env:TEMP 'swiftdrop-node-extract'
$targetDir = Join-Path $PSScriptRoot 'nodejs'

Write-Host "Downloading $zipName (~30 MB)..."
Invoke-WebRequest -Uri $downloadUrl -OutFile $zipPath -UseBasicParsing

if (Test-Path $extractDir) {
    Remove-Item -Path $extractDir -Recurse -Force
}

Write-Host 'Extracting Node.js portable archive...'
Expand-Archive -Path $zipPath -DestinationPath $extractDir -Force

$extractedSubdir = Join-Path $extractDir $folderName
if (-not (Test-Path $extractedSubdir)) {
    throw "Expected extracted folder not found: $extractedSubdir"
}

if (Test-Path $targetDir) {
    Remove-Item -Path $targetDir -Recurse -Force
}

Move-Item -Path $extractedSubdir -Destination $targetDir

Remove-Item -Path $zipPath -Force -ErrorAction SilentlyContinue
Remove-Item -Path $extractDir -Recurse -Force -ErrorAction SilentlyContinue

$nodeVer = & (Join-Path $targetDir 'node.exe') -v
Write-Host "Installed portable Node.js $nodeVer to $targetDir"

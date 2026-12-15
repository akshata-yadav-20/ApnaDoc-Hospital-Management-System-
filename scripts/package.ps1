# Builds a distributable zip of the project.
# Runtime and generated folders (node_modules, .git, .mysql, test output) are
# excluded so the archive is small and never contains locked database files.
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$output = Join-Path $root 'apnadoc.zip'
$staging = Join-Path ([System.IO.Path]::GetTempPath()) ("apnadoc-package-" + [guid]::NewGuid().ToString('N'))

$excludeDirs = @('node_modules', '.git', '.mysql', 'test-results', 'playwright-report', 'coverage')
$excludeFiles = @('apnadoc.zip', '.env', 'Thumbs.db', '.DS_Store')

try {
  New-Item -ItemType Directory -Path $staging | Out-Null

  Get-ChildItem -Force -LiteralPath $root | Where-Object {
    $excludeDirs -notcontains $_.Name -and $excludeFiles -notcontains $_.Name
  } | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination $staging -Recurse -Force
  }

  Get-ChildItem -LiteralPath $staging -Recurse -Force -File | Where-Object {
    $_.Name -in $excludeFiles -or $_.FullName -match '\\test-results\\|\\playwright-report\\|\\coverage\\'
  } | Remove-Item -Force

  if (Test-Path -LiteralPath $output) {
    Remove-Item -LiteralPath $output -Force
  }

  Compress-Archive -Path (Join-Path $staging '*') -DestinationPath $output -CompressionLevel Optimal
  Write-Host "Created $output"
}
finally {
  if (Test-Path -LiteralPath $staging) {
    Remove-Item -LiteralPath $staging -Recurse -Force
  }
}

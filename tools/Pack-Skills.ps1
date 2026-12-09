<#
.SYNOPSIS
    Packar varje skill i skills/ till en zip i dist/ för uppladdning i Claude-appen.

.DESCRIPTION
    Varje zip innehåller skillens mapp med SKILL.md överst, t.ex. eazystock-larm/SKILL.md.
    Sökvägarna i zipen skrivs med snedstreck (/), annars kan uppladdningen misslyckas.
    Mappen evals/ tas inte med.

.EXAMPLE
    .\tools\Pack-Skills.ps1
#>
[CmdletBinding()]
param(
    [string]$Utmapp = (Join-Path $PSScriptRoot '..\dist')
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$skillrot = (Resolve-Path (Join-Path $PSScriptRoot '..\skills')).Path
New-Item -ItemType Directory -Force -Path $Utmapp | Out-Null
$Utmapp = (Resolve-Path $Utmapp).Path

foreach ($skill in Get-ChildItem -Path $skillrot -Directory) {
    if (-not (Test-Path (Join-Path $skill.FullName 'SKILL.md'))) { continue }

    $zip = Join-Path $Utmapp "$($skill.Name).zip"
    if (Test-Path $zip) { Remove-Item $zip -Force }

    $arkiv = [System.IO.Compression.ZipFile]::Open($zip, [System.IO.Compression.ZipArchiveMode]::Create)
    try {
        $filer = Get-ChildItem -Path $skill.FullName -Recurse -File |
            Where-Object { $_.FullName -notmatch '[\\/]evals[\\/]' }
        foreach ($fil in $filer) {
            $relativ = $fil.FullName.Substring($skillrot.Length + 1) -replace '\\', '/'
            [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($arkiv, $fil.FullName, $relativ) | Out-Null
        }
    }
    finally {
        $arkiv.Dispose()
    }
    Write-Host "Packade $($skill.Name) -> $zip"
}

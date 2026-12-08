param([ValidateSet('claude','gemini','codex')][string]$Agent = 'codex')
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$source = Join-Path $root '.agents/skills'
$relative = @{claude='.claude/skills';gemini='.gemini/skills';codex='.agents/skills'}[$Agent]
$target = Join-Path $root $relative
if ($Agent -eq 'codex') { Write-Host 'Already installed under .agents/skills'; exit 0 }
New-Item -ItemType Directory -Force -Path $target | Out-Null
Get-ChildItem -LiteralPath $source -Directory | ForEach-Object {
  $dst = Join-Path $target $_.Name
  if (Test-Path $dst) { Write-Warning "Skip existing $dst" }
  else { Copy-Item -LiteralPath $_.FullName -Destination $dst -Recurse; Write-Host "Installed $dst" }
}
Write-Host 'Check agent version supports the selected project skills directory.'

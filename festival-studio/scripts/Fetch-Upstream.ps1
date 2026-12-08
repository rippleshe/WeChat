param([string]$Destination = (Join-Path (Get-Location) '.upstream-skills'))
$ErrorActionPreference = 'Stop'
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'Install Git first.' }
New-Item -ItemType Directory -Force -Path $Destination | Out-Null
$repos = [ordered]@{
 'cloudbase-skills'='https://github.com/TencentCloudBase/skills.git';
 'stitch-skills'='https://github.com/google-labs-code/stitch-skills.git';
 'anthropic-skills'='https://github.com/anthropics/skills.git';
 'ui-ux-pro-max'='https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git';
 'wechat-fullstack'='https://github.com/Unclechan97/wechat-miniprogram-fullstack.git';
 'wechat-ai-dev'='https://github.com/upgiorgio/wechat-miniprogram-ai-dev.git'
}
$report = @(); $failed = 0
foreach ($entry in $repos.GetEnumerator()) {
 $target = Join-Path $Destination $entry.Key
 if (-not (Test-Path $target)) {
   & git clone --depth 1 -- $entry.Value $target
   if ($LASTEXITCODE -ne 0) { $failed++; $report += [pscustomobject]@{repo=$entry.Value;commit='';status='failed'}; continue }
 }
 if (-not (Test-Path (Join-Path $target '.git'))) { $failed++; $report += [pscustomobject]@{repo=$entry.Value;commit='';status='existing non-git path; skipped'}; continue }
 $origin = & git -C $target remote get-url origin
 if ($LASTEXITCODE -ne 0 -or $origin -ne $entry.Value) { $failed++; $report += [pscustomobject]@{repo=$entry.Value;commit='';status='origin mismatch; skipped'}; continue }
 $sha = & git -C $target rev-parse HEAD
 if ($LASTEXITCODE -ne 0) { $failed++; continue }
 $report += [pscustomobject]@{repo=$entry.Value;commit=$sha;status='available'}
}
$report | ConvertTo-Json -Depth 4 | Set-Content -Encoding UTF8 (Join-Path $Destination 'manifest.json')
$report | Format-Table -AutoSize
Write-Host 'Review upstream LICENSE and scripts before installing. No repo scripts executed.'
if ($failed -gt 0) { exit 1 }

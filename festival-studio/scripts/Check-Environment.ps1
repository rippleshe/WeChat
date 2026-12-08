$ErrorActionPreference = 'Continue'
Write-Host "Project: $((Get-Location).Path)"
foreach ($cmd in @('git','node','npm','python','wechatide')) {
  $c = Get-Command $cmd -ErrorAction SilentlyContinue
  if ($c) { Write-Host "$cmd : $($c.Source)"; if ($cmd -in @('git','node','npm','python')) { & $cmd --version } }
  else { Write-Host "$cmd : not on PATH (optional for some workflows)" }
}
$roots = @($env:ProgramFiles, ${env:ProgramFiles(x86)}, $env:LOCALAPPDATA, 'D:\ZPan') | Where-Object { $_ }
foreach ($r in $roots) {
  foreach ($rel in @('WeChatDevTools','Tencent\微信web开发者工具','Tencent\微信开发者工具','Programs\Tencent\微信开发者工具','Tencent\WeChat DevTools')) {
    $p = Join-Path $r $rel
    if (Test-Path $p) { Write-Host "Possible IDE: $p" }
  }
}
Write-Host 'If IDE not found, locate its installed directory manually. No software installed.'

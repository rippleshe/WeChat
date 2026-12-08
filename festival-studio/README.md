# 节日互动小程序 · Agent 开发技能包

2026-12-08｜项目名待定。这个包是开发工具包，不是已经上线的小程序。

## 使用
1. 在 WeChat 外层目录下建立独立子目录（例如 `festival-studio`，仅占位）。将压缩包中的文件解压到该子目录，保留隐藏目录 `.agents`。
2. Codex 读取 `AGENTS.md` 与 `.agents/skills/`。Claude Code / Gemini CLI 可运行 `scripts/Install-LocalSkills.ps1` 复制本包技能到各自目录（先核实客户端版本支持的发现路径；Antigravity 按其版本配置项目级 skills）。无需全局安装。
3. 先让代理读 `docs/01-产品初议.md`、`docs/02-开发环境.md`、`docs/03-设计与绘制.md`，讨论设计，不自动实现所有功能。
4. Windows PowerShell 从子项目根目录执行 `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/Check-Environment.ps1`。该脚本仅检查环境，不安装软件。
5. 需要上游技能时运行 `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/Fetch-Upstream.ps1`。默认只 clone 到 `.upstream-skills/`，不会执行仓库脚本或覆盖本地技能；联网、Git 必需。阅读许可证和内容后再按 `docs/04-上游技能与案例.md` 安装。
6. 可选：用微信开发者工具导入 `starter/` 测试本地骨架；使用实际 AppID 时在 IDE 中配置。骨架仅包含静态圣诞树、交互热点和本地预览，不具备真实好友协作。

## 内容
- 8 个原创、可离线读取的 SKILL.md；项目级 AGENTS.md。
- 产品初议、技术与环境、绘图工作流、上游技能/案例清单、验收清单。
- Windows 环境检查、上游获取、本地技能安装脚本。
- 零 npm 依赖的原生小程序 smoke-test 骨架，含 3 个原创 SVG 素材源及对应 PNG。

## 边界
容器 DNS 无法访问 GitHub，故未下载第三方完整仓库；原版通过脚本由用户电脑获取。未在 Windows / 微信开发者工具或真实 AppID 上运行。不要把本包当成正式发布版本。未连接 Stitch、云开发或本机 Adobe。默认采用原生 JS 作可撤销的原型选择，正式语言与后台须讨论。

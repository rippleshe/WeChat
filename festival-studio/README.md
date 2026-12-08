# festival-studio · 一院暖灯（2027 丁未新春·元宵首发）

原创故宫纸艺 × 暮绯红金风格的多节日情感互动微信小程序正式工程（暂定目录名 `festival-studio`，底层主题解耦，支持无缝扩展情人节信箱、生日蛋糕、中秋孔明灯与日常心意）。

## 设计资产链接
- **Figma 设计系统与 6 屏高保真稿**：[Festival Studio · 一院暖灯 UI & Design System](https://www.figma.com/design/0Sj3fNNYkr27rlmgpTQ0vI)
- **Canva 微信 5:4 分享封面**：<https://canva.link/m3ghp663e7jdw42>
- **设计系统与产品规范**：[DESIGN.md](./DESIGN.md) · [docs/01-产品初议.md](./docs/01-产品初议.md) · [design/asset-manifest.json](./design/asset-manifest.json)

## 核心功能与十维巧思
- **5 个完整精致页面**：
  - `pages/home`：活的示范灯院、除夕拆签倒计时、新年求签筒浮标、单主动作引导
  - `pages/setup`：个人灯院 / 小群共创模式、4 套精品纸艺庭院实时预览、6 款门楣四字横批、拆签时间设定、随机搭配
  - `pages/space`：四档灯火盛景渐暖光影与进度条、金烟花与飘金雪、多进院落翻幕、主人/访客双视角体验
  - `pages/keepsakes`：收到的灯签、开春小约定卡包（非金融心意券支持撕票核销）、跨节日作品柜、小群共创入口
  - `pages/settings`：院落与横批管理、匿名开关、重置并撤销旧邀请链接、烟花与减弱动效偏好、本地 Mock 双视角与拆签模拟开关
- **7 个高复用组件**：`nav-bar`、`courtyard-stage`、`lantern-picker-sheet`、`hand-draw-modal`（Canvas 2D 素灯三色墨手绘工坊）、`reveal-letter-modal`、`fortune-slip-modal`（2027 丁未新年求签筒）、`poster-export-modal`（Canvas 2D 750×1200 年画纪念海报导出）。

## 本地开发与校验命令

```powershell
cd d:\23661\桌面\wechat\festival-studio
pnpm install
pnpm run build:assets   # 重新由 design/source/*.svg 渲染 miniprogram/assets/*.png
pnpm run verify         # 依次运行：tsc 严格类型校验 + 全部 SCSS 编译 + 10 项安全契约单测 + 主包体积审计
```

## 在微信开发者工具中运行体验
1. 打开 `D:\ZPan\WeChatDevTools\微信开发者工具.exe` 并微信扫码登录；
2. 选择「导入项目」，目录选择 **`d:\23661\桌面\wechat\festival-studio`**（注意不是 `starter/`）；
3. 默认配置 `touristappid`（游客模式），无需正式 AppID 即可直接在模拟器完整试玩建院、挂预设灯/Canvas 手绘素灯、抽新年签、生成海报、切好友视角及在「设置」中一键开启「模拟除夕拆签」体验拆灯签与撕票核销；
4. 准备接正式 CloudBase 与真机双账号联调时，将 `project.config.json` 的 `appid` 替换为正式 AppID 即可。

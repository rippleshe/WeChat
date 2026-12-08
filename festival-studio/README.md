# festival-studio · 岁时暖灯 / 一院暖灯（2027 丁未新春·元宵首发）

原创故宫纸艺 × 朱漆月洞门风格的多节日情感互动微信小程序正式工程（暂定代码目录 `festival-studio`，底层主题与数据模型完全解耦，支持无缝扩展情人节信箱、生日蛋糕、中秋孔明灯与日常时光胶囊）。

## 账号与工程基础信息
- **正式 AppID**：`wx79340afae59ad553`
- **原始 ID**：`gh_99e7ccf2bd0c`
- **主体与服务类目**：个人主体 · `工具 > 备忘录` / `工具 > 图片/音频/视频`（零第三方广告、非金融纯心意交互）
- **正式小程序头像成图**（可直接上传微信公众平台）：
  - 高清推荐：`design/brand/app_logo_512.png`（512×512 无损 PNG，228 KB，方/圆双裁切居中校验通过）
  - 规范尺寸：`design/brand/app_logo_144.png`（144×144 PNG，19.6 KB）

## 设计与美术资产链接
- **Figma 设计系统与三套视觉重构原型**：
  - 总文件：[Festival Studio · 一院暖灯 UI & Design System](https://www.figma.com/design/0Sj3fNNYkr27rlmgpTQ0vI)
  - 情绪板与三套独立美术方向原型：[Moodboard & 3 Art Directions](https://www.figma.com/design/0Sj3fNNYkr27rlmgpTQ0vI?node-id=22-195)
- **Canva 微信 5:4 分享封面**：<https://canva.link/m3ghp663e7jdw42>（已无损导入 `miniprogram/assets/share/share_cover.jpg`，68.3 KB）
- **完整文档与清单**：
  - [DESIGN.md](./DESIGN.md)（**v3.0 视觉重构总纲**：实测传统矿物色面积律、字体克制、十不准与 3x DPR 红线）
  - [docs/07-视觉研究与审美参考库.md](./docs/07-视觉研究与审美参考库.md)（**15 个真实网站 / 18 件案例拆解 + 清晰度与 DPR 硬核体检**）
  - [docs/01-产品初议.md](./docs/01-产品初议.md)（竞品拆解与核心情感闭环）
  - [docs/02-开发环境.md](./docs/02-开发环境.md)（Windows 环境、CloudBase 与架构）
  - [docs/05-验收清单.md](./docs/05-验收清单.md)（P0~P5 阶段验收进度）
  - [docs/06-美术提示词与资产共创手册.md](./docs/06-美术提示词与资产共创手册.md)（美术基因、生图提示词与资产清单）
  - [design/asset-manifest.json](./design/asset-manifest.json)（27 件全量运行态资产校验清单）

## 已落地的高定美术与工程能力
- **全套实绘故宫纸艺资产（主包总计 1163.0 KB / 2048 KB）**：
  - **4 套月洞门冬夜庭院场景**：`朱檐雪梅院`（HD 母版）、`宫墙暖灯廊`（HD 母版）、`月夜放河灯`（概念锐化版）、`青瓦团圆窗`（概念锐化版）。
  - **13 盏原创花灯**：6 盏喜庆款（醒狮、2027 丁未小羊、暖橘柿子、冰糖葫芦、腊梅六角宫灯、双鱼莲花灯）+ 6 盏好友梗款（暖炉小火锅、摸鱼锦鲤、围炉青瓷茶、纸折金元宝、早睡弯月、玉兔抱月）+ 1 盏素宣手绘灯。
  - **5 枚海棠花窗纸艺图标** + **折纸暖灯品牌徽章** + **Canva 5:4 分享封面**。
- **5 个完整页面**：`home`、`setup`、`space`、`keepsakes`、`settings`（院主/访客双视角严格分离）。
- **7 个高复用组件**：`nav-bar`、`courtyard-stage`（月洞门九宫格精准对齐）、`lantern-picker-sheet`、`hand-draw-modal`（Canvas 2D 素灯手绘）、`reveal-letter-modal`（可翻页灯签簿 + 撕票核销）、`fortune-slip-modal`（摇一摇求 2027 新年签）、`poster-export-modal`（所见即所得真实庭院+花灯+手绘 Canvas 海报）。
- **异步仓储与安全云网关骨架**：`miniprogram/services/repository.ts`（`ISceneRepository` 契约支持一键切换 `LocalMockRepository` / `CloudBaseRepository`）与 `cloudfunctions/lanternGateway/index.js`（服务端 `OPENID`、`msgSecCheck`、时间锁与幂等，未部署）。

## 本地开发、换图与校验命令

```powershell
cd d:\23661\桌面\wechat\festival-studio
pnpm install
pnpm run optimize:assets  # 将 design/incoming/{scenes,lanterns,icons,brand,share} 规范化并无损压缩至 miniprogram/assets/
pnpm run verify           # 依次运行：tsc 严格类型校验 + 全部 SCSS 编译 + 10 项安全契约单测 + 主包体积审计
```

## 在微信开发者工具中运行体验
1. 打开 `D:\ZPan\WeChatDevTools\微信开发者工具.exe` 并微信扫码登录；
2. 选择「导入项目」，目录选择 **`d:\23661\桌面\wechat\festival-studio`**（已绑定正式 AppID `wx79340afae59ad553`）；
3. 本地纯预览阶段「后端服务」先选「不使用云服务」，模拟器即可完整试玩全部 5 页交互、Canvas 手绘、海报导出、好友/院主视角切换及除夕拆签模拟；
4. 准备联调真实双账号与云端时，确认微信云开发配额与费用后在 `miniprogram/services/repository.ts` 填入 `CLOUD_ENV_ID` 并部署 `cloudfunctions/lanternGateway`。

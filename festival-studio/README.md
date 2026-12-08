# festival-studio · 一院暖灯（2027 丁未新春·元宵首发）

原创「故宫纸艺 × 暮绯红金月洞门 × 暖宣纸半栏交互」节日情感互动微信小程序正式工程（代码目录 `festival-studio`，底层主题配置解耦，后续可在备齐高清原画后自然延展情人节、生日、中秋等跨节日主题）。

## 账号与工程信息
- **正式 AppID**：`wx79340afae59ad553`
- **原始 ID**：`gh_99e7ccf2bd0c`
- **主体与服务类目**：个人主体 · `工具 > 备忘录` / `工具 > 图片/音频/视频`（零第三方广告、非金融纯心意交互）
- **正式小程序头像成图**（可直接上传微信公众平台）：
  - 高清推荐：`design/brand/app_logo_512.png`（512×512 无损 PNG，228 KB，方/圆裁切安全区校验通过）
  - 规范尺寸：`design/brand/app_logo_144.png`（144×144 PNG，19.6 KB）

## 核心设计与文档导航
- **Figma 设计稿与矢量组件库**：[Festival Studio · 一院暖灯 6 屏精修全案](https://www.figma.com/design/0Sj3fNNYkr27rlmgpTQ0vI)
- **Canva 微信 5:4 分享封面**：<https://canva.link/m3ghp663e7jdw42>（已导入 `miniprogram/assets/share/share_cover.jpg`，68.3 KB）
- **项目文档**：
  - [DESIGN.md](./DESIGN.md)（核心视觉总纲：六屏红金宣纸风格、Figma 组件素材先行、半栏无填表交互、3x 清晰度红线）
  - [docs/01-产品初议.md](./docs/01-产品初议.md)（产品定位、情感闭环与跨节延展原则）
  - [docs/02-开发环境.md](./docs/02-开发环境.md)（Windows 环境、CloudBase 与架构）
  - [docs/03-设计与绘制.md](./docs/03-设计与绘制.md)（Figma → 3x PNG 资产管线与 Canvas 边界）
  - [docs/05-验收清单.md](./docs/05-验收清单.md)（P0~P5 阶段验收进度与上线阻断项）
  - [docs/09-首发上线自检与部署清单.md](./docs/09-首发上线自检与部署清单.md)（**v1.0 上线实操清单**：CloudBase 部署、数据库安全规则、双账号真机测试、隐私指引与备案提审）
  - [docs/06-美术提示词与资产共创手册.md](./docs/06-美术提示词与资产共创手册.md)（美术基因、生图提示词与资产规范）
  - [design/asset-manifest.json](./design/asset-manifest.json)（运行态资产校验清单）

## 核心体验与已落地能力
- **全屏实景 + 半栏实时定制（零跳转填表）**：在首页全屏暖灯夜院上直接滑出暖宣纸半栏抽屉（`courtyard-setup-sheet`），切画卷、换门楣横批时上方夜院实时联动，一步直达自己的共享灯院。
- **3x 真高清资产**：
  - 2 套真高清月洞门场景：`朱檐雪梅院`（1080×1920）、`宫墙暖灯廊`（941×1672）；
  - 13 盏原创花灯：12 盏无噪点高清透明纸灯（240×400）+ 1 盏素宣手绘灯；
  - 8 枚 96×96 32-bit RGBA 矢量重绘图标 + 品牌徽章 + 5:4 分享封面。
- **不限人数无限多进院落**：单进 9 盏，满 9 盏自动延展下一进，原生 `<swiper>` 60fps 窗口虚拟化滑览（已通过 105 人 / 12 进单测）。
- **完整情感闭环**：挂花灯写灯签、Canvas 2D 素灯手绘（`640×520`）、除夕时间锁拆灯签簿、开春约定卡撕票核销、摇签求 2027 丁未新年签、3x 高清年画海报导出（`1080×1728`）、院主/访客双视角与隐私重置。

## 本地校验与运行

```powershell
cd d:\23661\桌面\wechat\festival-studio
pnpm install
pnpm run optimize:assets  # 处理 design/incoming/ 高清资产并输出至 miniprogram/assets/
pnpm run verify           # tsc 严格类型校验 + 全部 SCSS 检查 + 11 项安全/规模单测 + 主包体积审计
```

在微信开发者工具（`D:\ZPan\WeChatDevTools\微信开发者工具.exe`）导入 **`d:\23661\桌面\wechat\festival-studio`** 即可完整预览全部交互；上线前确认微信云开发配额后填入 `CLOUD_ENV_ID` 并部署 `cloudfunctions/lanternGateway`。

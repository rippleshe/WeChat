---
name: festival-stitch-workflow
description: Use Google Stitch or design prototypes to create screens and design tokens, then translate approved designs to native WeChat Mini Program implementation.
---

# Stitch → 原生小程序
1. 检查 Stitch MCP 是否真的连接；无连接则输出可复制的设计 brief，不能声称已生成设计。
2. 给 Stitch 的 brief 包含移动端单列画布、一个核心物件、3–5 个页面状态、微信安全区、明确禁止项、主题 token 与参考资产；要求多个不同方向而非重复变体。
3. 选择一种方向后导出截图、DESIGN.md、组件尺寸和必要图层。保留原始导出；将 HTML 当成视觉参考而非生产代码。
4. 建映射：div→view，文字→text，img→image，交互→button/bindtap，表单→input/textarea，复杂画布→canvas；CSS unsupported 特性逐项改写。禁止使用浏览器 DOM 事件。
5. 将设计 token 映射到 WXSS，独立素材用路径引用。保持可点击控件与插画分层；支持键盘/安全区/屏幕变化。
6. 模拟器截图与批准稿对照；修复结构、间距、字重、主体比例、状态和低端机性能；不因截图一致而忽略交互。

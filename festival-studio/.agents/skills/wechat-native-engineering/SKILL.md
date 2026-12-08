---
name: wechat-native-engineering
description: Build and debug native WeChat Mini Programs, WXML WXSS JavaScript TypeScript, routing and developer tools; use for native implementation and environment setup.
---

# 原生小程序工程
- 先读 docs/02-开发环境.md，检查 project.config.json、miniprogramRoot、appid、编译入口与现存文件。不要在外层 WeChat 初始化工程。
- 参照 https://github.com/wechat-miniprogram/miniprogram-demo 和 https://developers.weixin.qq.com/miniprogram/dev/framework/ ，验证实际基础库/API；未知接口不编造。
- 页面用 WXML/WXSS，JS/TS 管理状态。组件 property/event 定义清晰。普通交互首选原生 view/button/image；不要把 Stitch 的 HTML 原封不动搬入。
- 使用 wx.* 而非 window/document/localStorage；缓存不是授权依据。路由参数仅传不透明 ID；分享路径由页面返回，验证长度与编码。
- setData 只传视图必要的小对象；高频绘图走画布上下文，避免逐点全量同步。onHide/onUnload 清理定时器及动画；处理重复点击与异步页面销毁。
- 适配安全区、字体缩放、键盘、低端设备；用页面 query 测真实布局，设计稿像素不直接等于 rpx。
- 开发者工具导入后检查控制台、网络、编译；CLI 参数先用本机 help 验证，不能假设 MCP 已连接。发布与上传只在授权后。
- 输出变更清单、API 依据、模拟器及真机验证状态；首次跑不通先定位配置/登录/网络而非重写代码。

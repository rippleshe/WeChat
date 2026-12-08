---
name: festival-canvas-interaction
description: Implement WeChat Canvas 2D drawing, handwriting, draggable ornaments, animated scenes and share poster export.
---

# Canvas 2D 互动绘制
- 先决定是否真的需要 canvas。静态树+可点击挂饰优先 image 与原生 view；仅手绘/复杂合成/大量独立动画使用 canvas。不要用 canvas 重画所有导航和表单。
- 通过 selector query 获取 type=2d 节点和实际 CSS 尺寸，按照 DPR 设置 backing store 后 scale；重设 width/height 会清空状态。触点统一映射到逻辑坐标，真机验证触点与矩形坐标口径。
- 挂件场景数据与渲染分离：id、assetId、x/y 归一化坐标、rotation、scale、z、slotId；命中从上层到下层，重叠时提供选择/扩大点击区域。服务器分配槽位或事务避免冲突；页面尺寸不改变存储位置。
- 手绘存 stroke 列表（颜色、线宽、点序列、工具类型）；按笔撤销重做、清空需确认。限制点数、压缩与导出尺寸；不把每个触点 setData。处理 touchcancel 和页面隐藏。
- 动画使用实际节点支持的 requestAnimationFrame 或可验证替代，停止后台循环，减少粒子数量；静态缓存层避免重绘。提供减少动效设置。
- 海报：等全部图片加载再合成，处理网络图片下载失败和文字换行，使用 wx.canvasToTempFilePath 的对应 Canvas 2D 参数；检查授权、相册保存失败、DPR 与文件大小。分享卡与保存海报是两条路径。
- 验证空/满、长文、多 DPI、屏幕旋转或尺寸变化、连续撤销、低端机、导出失败；输出明确的真机待测项。

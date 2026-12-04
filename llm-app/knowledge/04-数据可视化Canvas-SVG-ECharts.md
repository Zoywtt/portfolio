# 数据可视化：Canvas、SVG 与 ECharts

## Canvas 基础

Canvas 是一块位图画布，通过 `getContext("2d")` 获得绘图上下文。它没有 DOM 节点概念，绘制完成后浏览器只保留像素，因此无法用 CSS 单独控制某个图形，也不支持无障碍读取。

高清屏适配必须按设备像素比放大画布：

```javascript
const zyf_dpr = window.devicePixelRatio || 1;
zyf_canvas.width = zyf_cssWidth * zyf_dpr;
zyf_canvas.height = zyf_cssHeight * zyf_dpr;
zyf_canvas.style.width = zyf_cssWidth + "px";
zyf_canvas.style.height = zyf_cssHeight + "px";
zyf_ctx.scale(zyf_dpr, zyf_dpr);
```

动画使用 `requestAnimationFrame`，每帧先 `clearRect` 再重绘。粒子文字动画的常见做法是：先用离屏 canvas 绘制文字，读取像素数据，把不透明像素坐标收集为粒子目标点，再让粒子带缓动插值靠近目标。

## SVG

SVG 是矢量图，每个图形都是 DOM 节点，可用 CSS 与事件控制，缩放不失真，适合图标、架构图、流程图。

常用元素包括 `rect`、`circle`、`line`、`path`、`text`、`g`、`defs`、`marker`。`viewBox` 定义内部坐标系，是实现自适应的关键。用 `marker-end` 可以给连线添加箭头；用 `foreignObject` 可以在 SVG 中嵌入 HTML。

Canvas 与 SVG 的选择：图形数量很大、需要逐帧重绘时选 Canvas；需要交互、可访问、样式可控时选 SVG。

## ECharts

ECharts 是声明式图表库，核心是 `option` 配置对象。初始化 `echarts.init(dom)` 后调用 `setOption(option)` 渲染，窗口尺寸变化时调用 `chart.resize()`。

常用图表类型与关键配置：

- 柱状图：`xAxis` + `yAxis` + `series.type = "bar"`
- 折线图：`series.type = "line"`，`smooth` 控制平滑，`areaStyle` 画面积
- 饼图与环形图：`series.type = "pie"`，`radius: ["42%", "64%"]` 形成环
- 散点图：`series.type = "scatter"`，双 y 轴可做安斯库姆四重奏
- 雷达图：`radar.indicator` 定义维度，`series.type = "radar"`
- 仪表盘：`series.type = "gauge"`，`progress` 显示进度环
- 地图：先用 `echarts.registerMap("china", geoJson)` 注册，再配 `geo` 与 `series.type = "map"`

本地地图文件通常从 `https://geo.datav.aliyun.com` 或 echarts 官方仓库获取 GeoJSON。`file://` 直接打开页面时，浏览器会阻止 `fetch` 本地 JSON，需要改用脚本包裹数据或通过本地服务器访问。

## three.js

three.js 是 WebGL 封装库，渲染三维场景需要三要素：Scene、Camera、Renderer。物体由 Geometry 与 Material 组成 Mesh，加入场景后调用 `renderer.render(scene, camera)`。

`CylinderGeometry(radiusTop, radiusBottom, height, radialSegments, heightSegments, openEnded, thetaStart, thetaLength)` 通过 `thetaStart` 与 `thetaLength` 可以画出扇形柱体，多段拼合即成 3D 环形饼图。

透明背景调用 `renderer.setClearColor(0x000000, 0)` 并把 `alpha: true` 传给渲染器。交互旋转通常监听 `pointerdown`/`pointermove`，改变目标物体或相机的 `rotation.y`。

## 图表选型建议

数据关系简单、追求加载速度时用 ECharts；需要品牌化定制与复杂动画时可以手写 Canvas 或 SVG；需要空间感与演示效果时用 three.js。不要为了炫技牺牲可读性，坐标轴、单位、图例、数据标签缺一不可。

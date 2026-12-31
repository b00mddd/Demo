# 01 - 基于 OpenGL 4.6 的现代实时 PBR 渲染引擎

基于 **C++17 / OpenGL 4.6 Core（DSA + Compute Shader）** 从零重构的现代实时渲染引擎，完整源码、着色器与模型贴图资产已托管至独立仓库：

- **完整源码仓库**：https://github.com/b00mddd/Modern-OpenGL46-Renderer

![赛博朋克廊庭实机渲染效果](screenshots/courtyard_showcase.png)

## 核心实现摘要
- **现代架构与 GPU-Driven**：OpenGL 4.6 DSA 不可变资源、17-Pass 声明式 RenderGraph（死 Pass 裁剪 / 内存别名 / 自动 `glMemoryBarrier`）、Compute Shader 视锥 + 上一帧 Hi-Z 遮挡剔除与 `glMultiDrawElementsIndirect` 间接合批。
- **光影与全局光照**：精简 G-Buffer（硬件深度坐标重建 + 运动矢量）、4 级联 Texel Snapping CSM + 16-tap PCSS 软阴影、3,456 簇 Clustered Shading（256 动态光源）、Kulla-Conty PBR + Clear Coat、Split-Sum IBL、GTAO 与全 GPU 动态 DDGI。
- **后处理与性能**：Hi-Z SSR、`160×90×64` Froxel 体积雾、Catmull-Rom + YCoCg TAA、256-bin 直方图自动曝光、Bloom、RCAS 锐化与 ACES Tonemap；`1280×720` 全开总耗时约 `4.2 ms`。

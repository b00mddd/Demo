# 04 - 白鹭引擎（Egret Engine）游戏实现【已预留位置】

本目录用于存放基于 **白鹭引擎（Egret Engine / TypeScript / EUI）** 开发的 HTML5 小游戏工程源码、美术配置资源与演示视频/截图。

---

## 预留目录结构

```text
04-egret-engine-games/
├── README.md          # 游戏简介、核心玩法、技术要点与运行说明（可替换为具体项目说明）
├── src/               # TypeScript 游戏逻辑源码（Main.ts、场景管理、状态机、对象池、UI 逻辑等）
├── resource/          # Egret 资源配置（default.res.json、default.thm.json、皮肤 eui_skins 与图片/音频）
└── media/             # 实机运行截图与演示视频（*.png / *.mp4）
```

*(工程配置文件如 `egretProperties.json`、`tsconfig.json`、`index.html` 可直接放在本目录根目录或具体子项目目录下；`.gitignore` 已默认忽略 `bin-debug/`、`bin-release/` 与 `node_modules/`。)*

---

## 后续上传白鹭引擎代码方法

将你的白鹭引擎工程文件（如 `src/`、`resource/`、`egretProperties.json`、`tsconfig.json`、`index.html` 及演示视频放到 `media/`）复制进本目录后，执行：

```powershell
git add 04-egret-engine-games/
git commit -m "Add Egret Engine H5 game implementation and demo media"
git push
```

## 建议补充内容清单
- **项目名称与定位**：例如《xxx（Egret H5 休闲/策略/跑酷小游戏）》
- **技术亮点**：EUI 界面适配、帧动画与龙骨动画（DragonBones）、事件分发与对象池优化、WebAudio/碰撞检测、微信/浏览器打包适配等。

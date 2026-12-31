# 04 - 白鹭引擎（Egret Engine）游戏实现

## 《回声考古 · 新王国残卷》（Echo Archive）

- **在线可玩链接**：[回声考古 · 新王国残卷](https://b00mddd.github.io/echo-archive/)
- **引擎与技术栈**：白鹭引擎 `@egret/engine/play` v7.0.6（ESM）+ `esbuild` + WebAudio 程序化配乐音效 + 2.5D 像素瓦片渲染
- **游戏类型**：古埃及新王国神话与历史 · 像素风史诗多周目叙事解谜

---

## 游戏简介

玩家扮演一名现代考古修复师。三年前，师父因揭发埃及新王国王表遭人为凿改而被学界除名；弥留之际将撕去末页的《纸草手札》交予你，并留下遗言：「看不清碑文时，斜着点一盏灯。」一场沙暴将你带入三千年前的玛阿特回声殿——在黎明前，替被抹去的名字作证。

### 核心特色
- **六幕史诗结构**：卡纳克蓬特回廊 → 阿玛尔纳孤日废都 → 帝王谷无名少年陵 → 拉美西斯书吏密档 → 光阶圣殿与称心坛 → 隐藏终章《无名者壁廊》（共 14 件主文物 / 42 步观察 / 2 处秘物 / 13 件证物）。
- **三层读史玩法**：`1 毛刷`（拂正史）→ `2 测绘尺`（勘凿痕）→ `3 圣油灯`（照遗愿，二周目觉醒为【显影之眼】）。
- **轻量化《逆转裁判》式出证质问**：集齐证物后与奈芙蒂蒂、书记官梅里展开多轮对质反驳。
- **多周目与五结局**：一周目受【正统黄金封印】限制进入固定结局并解锁二周目日食封面与【显影之眼】；二周目可开启帝王谷西壁时空裂隙取回现代末页，击碎黄金封印走向真结局 / 执灯者 / 失衡结局及隐藏终章。
- **动态扰动与复古视听**：错误推理会提高扰动值（`30/60/80` 阶梯触发伪证、幻象与虚门），并内置程序合成的古埃及调式配乐与 19 种交互音效。

### 操作说明
- `WASD` / 方向键 / 触屏摇杆：移动
- `1–5` / `Q` / 滚轮：切换工具（毛刷 / 测绘尺 / 圣油灯 / 回声罗盘 / 纸草手札）
- `E` / `Space` / 点击目标：交互、查验、对话或质证
- `I`：打开《纸草手札》（文物 / 人物 / 证物 / 王表）
- `ESC`：暂停菜单或关闭弹窗

---

## 目录结构

```text
04-egret-engine-games/
├── README.md
└── echo-archive/                  # 可直接 npm install && npm start 运行的完整源码
    ├── index.html                 # 网页入口与古埃及风格画布外框
    ├── main.mjs                   # 主循环、UI 弹窗、剧情演出调度与资源预加载
    ├── story.mjs                  # 序章、六幕入场、文物回声、证物、质证战与五结局剧本
    ├── rooms.mjs                  # 六幕地图、文物三层证词、秘物、裂隙与谜题数据
    ├── tilesRenderer.mjs          # 2.5D 像素墙地砖与神徽绘制
    ├── audio.mjs                  # WebAudio 程序化配乐与音效
    ├── navigation.mjs             # 回声罗盘寻路
    ├── storage.mjs                # v3 跨周目元存档与单局存档
    ├── build.mjs                  # 网页发布包构建脚本（输出 dist/）
    ├── package.json / package-lock.json
    ├── LICENSE / NOTICE
    ├── assets/                    # 46 张像素 PNG 素材（含手工精绘 player.png）+ asset-manifest.json
    └── tools/
        └── generate-pixel-assets.mjs  # 程序化像素素材生成脚本（自动保留 player.png）
```

*(已排除 `node_modules/` 与打包产物 `game.js`；本地运行时由 `npm start` 或 `npm run build` 自动生成。)*

---

## 本地运行与构建

```powershell
cd 04-egret-engine-games/echo-archive

# 安装依赖（白鹭引擎与 esbuild）
npm install

# 开发模式：自动监听打包并启动 http://127.0.0.1:8000/
npm start

# 生成独立网页发布包到 dist/
npm run build
```

---

## 致谢与许可
代码遵循 `Apache-2.0` 许可（详见 `echo-archive/LICENSE` 与 `echo-archive/NOTICE`），基于 [Egret Engine v7.0.6](https://github.com/cnedwin/Egret_rebuild)。

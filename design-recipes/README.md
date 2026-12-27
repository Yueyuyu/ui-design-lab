# 交互与视觉方案库（Design Recipes）

本目录收录**值得长期复用的局部微交互、动效手感、组件模式与专项视觉风格**，与 `systems/` 中的完整设计系统分层互补：

- **L1 完整设计语言（`systems/*`）**：决定整个产品基调的完整套系（Token、七态组件、文档与组件包）。
- **L2 局部交互与视觉方案库（`design-recipes/*` → `#/recipes`）**：轻量收录单个好交互、动效配方、材质隐喻或品牌字标，自动接入 Gallery 可视化试玩与一键复制 AI 指令。
- **L3 高频 UI 表达词典（`src/glossary/terms.json` → `#/glossary`）**：用大白话反查专业 UI 词与常见产品设计语言，勾选后自动拼装需求提示词。

## 已收录方案目录

| 方案 ID | 名称 | 类型 | 来源出处 | 入口 |
| --- | --- | --- | --- | --- |
| `spring-micro-interactions` | 物理弹簧微交互多卡片墙 | 可玩 Demo | Damini Maurya (`@UxDamini_`) · [X 原帖](https://x.com/UxDamini_/status/2135281498672832800) | [recipe.json](spring-micro-interactions/recipe.json) · [Demo.jsx](spring-micro-interactions/Demo.jsx) |
| `apple-bento-widgets` | 北欧 / Apple 极简移动端小组件墙 | 可玩 Demo | Harshit (`@oiharshit`) · [X 原帖](https://x.com/oiharshit/status/2135232713632395650) | [recipe.json](apple-bento-widgets/recipe.json) · [Demo.jsx](apple-bento-widgets/Demo.jsx) |
| `spiral-subscription-calendar` | 螺旋线圈台历订阅账单交互 | 可玩 Demo | Maksym Kunytsia (`@marten_maxxx`) · [X 原帖](https://x.com/marten_maxxx/status/2135395547121176906) | [recipe.json](spiral-subscription-calendar/recipe.json) · [Demo.jsx](spiral-subscription-calendar/Demo.jsx) |
| `travel-language-switcher` | “像旅行一样”的语言切换浮层菜单 | 可玩 Demo | ozkan (`@ozkanhancioglu`) · [X 原帖](https://x.com/ozkanhancioglu/status/2135008599252582621) | [recipe.json](travel-language-switcher/recipe.json) · [Demo.jsx](travel-language-switcher/Demo.jsx) |
| `rounded-brush-wordmark` | 圆润连笔手写字标（v1 品牌定稿） | 已定稿 | AppRoute 本项目原创生成 | [风格卡](rounded-brush-wordmark/STYLE.md) · [可复制描述](rounded-brush-wordmark/PROMPTS.md) · [manifest.json](rounded-brush-wordmark/manifest.json) |

## 轻量化收录规范（v2）

新增一条灵感或微交互案例，只需在 `design-recipes/<kebab-case-id>/` 创建：

1. **必填：`recipe.json`**（遵循 [recipe.schema.json](../schemas/recipe.schema.json)）：
   - `title` / `summary` / `category` / `tags`
   - `anatomy`（四要素拆解：`carrier` 载体形态、`surface` 表面材质、`trigger` 触发与状态、`motion` 动效手法）
   - `promptSnippet`（可直接喂给 AI 的复刻描述）与 `avoid`（避坑反面清单）
   - `source`（清晰标注作者、Handle、平台、原帖链接、摘录、收录日期与原创复刻边界）
   - `relatedTerms`（关联到 `src/glossary/terms.json` 的高频词 ID）
2. **可选：动图/无声循环视频或可玩 `Demo.jsx`**（支持双模片源）：
   - **纯动图模式（最快 30 秒收录）**：原创动图放 `design-recipes/<id>/assets/*.{mp4,webm,gif}` 并在 `recipe.json` 写 `"media": "assets/loop.webm"`；第三方原帖录屏放本机忽略目录 `.local-cache/recipe-media/<id>.{mp4,webm,gif}`，本地 `npm run dev` 自动以无声循环动图框播放且不提交至公开仓库。
   - **交互 Demo 模式**：提供 `Demo.jsx` + `demo.css`，默认像动图一样自动循环演示核心动作，用户点击画面即刻接管手动试玩（样式严格限定在 `[data-recipe-demo="<id>"]` 内并响应 `prefers-reduced-motion`）。
3. **可选：`assets/`**（静态定稿图或正反例图）。

> 历史 v1 格式的 `STYLE.md`、`PROMPTS.md`、`HISTORY.md`、`validation/` 与文件 `sha256` 全部降级为**品牌定稿类案例的可选强化档案**，不再作为日常灵感入库的硬门槛；Gallery 自动兼容发现 v1 与 v2 两类目录。

## 校验与复用命令

```bash
npm run recipes:check
```

校验所有方案的 Schema、原始来源字段、Demo 入口文件，以及方案库与表达词典（`src/glossary/terms.json`）之间的双向链接是否完整。

## 版权与来源边界

外部帖子链接仅用于标明交互与视觉灵感出处；本库所有 `Demo.jsx`、`demo.css` 与 SVG 图形均为原创前端实现，不包含原帖视频、第三方产品截图或受版权保护的品牌素材，且方案库不随 npm 组件包分发。详细授权说明见根目录 [NOTICE.md](../NOTICE.md)。

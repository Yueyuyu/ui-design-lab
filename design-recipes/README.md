# 交互与视觉方案库（Design Recipes）

本目录收录**值得长期复用的局部微交互、动效手感、组件模式与专项视觉风格**，与 `systems/` 中的完整设计系统分层互补：

- **L1 完整设计语言（`systems/*`）**：决定整个产品基调的完整套系（Token、七态组件、文档与组件包）。
- **L2 交互与视觉方案库（`design-recipes/*` → `#/recipes`）**：统一 `16:10` 画框，优先用本机无声循环动图（`.mp4` / `.webm` / `.gif`）或官方体验链接展示原汁原味效果，拒绝低配山寨手搓，并附带完整四要素拆解、避坑清单与一键可复制 AI 描述。
- **L3 高频 UI 表达词典（`src/glossary/terms.json` → `#/glossary`）**：用大白话反查专业 UI 词与常见产品设计语言，勾选后自动拼装需求提示词。

## 已收录方案目录

| 方案 ID | 名称 | 资源状态 | 来源出处 | 入口 |
| --- | --- | --- | --- | --- |
| `travel-language-switcher` | “像旅行一样”的语言切换浮层菜单 | [官方在线体验 & 免费源码](https://uilibrary.dev/lab/countries) | ozkan (`@ozkanhancioglu`) · [X 原帖](https://x.com/ozkanhancioglu/status/2135008599252582621) | [recipe.json](travel-language-switcher/recipe.json) |
| `spring-micro-interactions` | 物理弹簧微交互多卡片墙 | [免费 AI 动效 Skill](https://uxdamini-skills.pages.dev/) | Damini Maurya (`@UxDamini_`) · [X 原帖](https://x.com/UxDamini_/status/2135281498672832800) | [recipe.json](spring-micro-interactions/recipe.json) |
| `apple-bento-widgets` | 北欧 / Apple 极简移动端小组件墙 | 视频参考（作者商业产品） | Harshit (`@oiharshit`) · [X 原帖](https://x.com/oiharshit/status/2135232713632395650) | [recipe.json](apple-bento-widgets/recipe.json) |
| `spiral-subscription-calendar` | 螺旋线圈台历订阅账单交互 | 视频参考（作者独立 App） | Maksym Kunytsia (`@marten_maxxx`) · [X 原帖](https://x.com/marten_maxxx/status/2135395547121176906) | [recipe.json](spiral-subscription-calendar/recipe.json) |
| `rounded-brush-wordmark` | 圆润连笔手写字标（v1 品牌定稿） | 已定稿 | AppRoute 本项目原创生成 | [风格卡](rounded-brush-wordmark/STYLE.md) · [可复制描述](rounded-brush-wordmark/PROMPTS.md) · [manifest.json](rounded-brush-wordmark/manifest.json) |

## 轻量化收录规范（v2）

新增一条灵感或微交互案例，只需在 `design-recipes/<kebab-case-id>/` 创建：

1. **必填：`recipe.json`**（遵循 [recipe.schema.json](../schemas/recipe.schema.json)）：
   - `title` / `summary` / `category` / `tags` / 可选 `palette`
   - `anatomy`（四要素拆解：`carrier` 载体形态、`surface` 表面材质、`trigger` 触发与状态、`motion` 动效手法）
   - `promptSnippet`（可直接喂给 AI 的复刻描述）与 `avoid`（避坑反面清单）
   - `source`（清晰标注作者、Handle、平台、原帖链接、摘录、收录日期与版权边界）
   - 可选 `resources`（登记官方在线体验、免费源码、免费 Skill 或关联产品状态）
   - `relatedTerms`（关联到 `src/glossary/terms.json` 的高频词 ID）
2. **本机动图框（推荐，10 秒入库）**：
   - 在 `npm run dev` 打开 `#/recipes` 后，直接把录屏或动图（支持 macOS `Cmd+Shift+5` 录出的 `.mov`，以及 `.mp4` / `.webm` / `.gif` / `.png`）**拖拽到对应卡片框上**或点击「拖入或选择动图」，即自动保存到本机忽略目录 `.local-cache/recipe-media/` 并立刻以 `16:10` 无声循环动图框播放（支持双击/按钮全屏放大），且绝不提交至公开 Git 仓库。
   - 若为本项目原创动图/定稿资产，可放在 `design-recipes/<id>/assets/` 并在 `recipe.json` 声明 `media` 或 `previewAsset`。
3. **可选 `Demo.jsx`**：仅在真正需要长期维护的高质量原创交互样本时提供，不要求为外部灵感强行手搓简化复刻。

> 历史 v1 格式的 `STYLE.md`、`PROMPTS.md`、`HISTORY.md`、`validation/` 与文件 `sha256` 全部降级为品牌定稿类案例的可选强化档案；Gallery 自动兼容发现 v1 与 v2 两类目录。

## 校验命令

```bash
npm run recipes:check
```

## 版权与来源边界

外部帖子链接与官方资源入口仅用于标明灵感出处与跳转访问，不打包、不再分发第三方视频或商业产品代码；本机录屏统一放在 `.gitignore` 忽略目录 `.local-cache/recipe-media/` 仅供本机预览。详细说明见 [NOTICE.md](../NOTICE.md)。

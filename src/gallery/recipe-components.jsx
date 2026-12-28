import { TravelLanguageMenu } from "../../libraries/recipes/travel-language-menu.tsx";
import { SpiralSubscriptionCalendar } from "../../libraries/recipes/spiral-subscription-calendar.tsx";
import { SpringMicroShowcase } from "../../libraries/recipes/spring-micro-showcase.tsx";
import { AppleBentoWidgets } from "../../libraries/recipes/apple-bento-widgets.tsx";
import { buildRecipeAgentPrompt } from "./recipe-utils.js";

const rawRecipeSourceLoaders = import.meta.glob("../../libraries/recipes/*.tsx", {
  query: "?raw",
  import: "default"
});

const rawRecipeSourceCache = new Map();

export const RECIPE_COMPONENT_MAP = {
  "travel-language-switcher": {
    recipeId: "travel-language-switcher",
    componentName: "TravelLanguageMenu",
    sourcePath: "libraries/recipes/travel-language-menu.tsx",
    fileName: "travel-language-menu.tsx",
    naturalWidth: 332,
    flush: false,
    waterfallWeight: 1.08
  },
  "spring-micro-interactions": {
    recipeId: "spring-micro-interactions",
    componentName: "SpringMicroShowcase",
    sourcePath: "libraries/recipes/spring-micro-showcase.tsx",
    fileName: "spring-micro-showcase.tsx",
    naturalWidth: 640,
    flush: true,
    waterfallWeight: 0.82
  },
  "apple-bento-widgets": {
    recipeId: "apple-bento-widgets",
    componentName: "AppleBentoWidgets",
    sourcePath: "libraries/recipes/apple-bento-widgets.tsx",
    fileName: "apple-bento-widgets.tsx",
    naturalWidth: 640,
    flush: true,
    waterfallWeight: 0.84
  },
  "spiral-subscription-calendar": {
    recipeId: "spiral-subscription-calendar",
    componentName: "SpiralSubscriptionCalendar",
    sourcePath: "libraries/recipes/spiral-subscription-calendar.tsx",
    fileName: "spiral-subscription-calendar.tsx",
    naturalWidth: 348,
    flush: true,
    waterfallWeight: 1.38
  }
};

export function getRecipeComponentMeta(recipeId) {
  return RECIPE_COMPONENT_MAP[recipeId] ?? null;
}

export async function loadRecipeComponentSource(recipeId) {
  const meta = getRecipeComponentMeta(recipeId);
  if (!meta) return "";
  const key = `../../${meta.sourcePath}`;
  if (rawRecipeSourceCache.has(key)) {
    return rawRecipeSourceCache.get(key);
  }
  const loader = rawRecipeSourceLoaders[key];
  if (!loader) return "// 源码文件未找到";
  const content = await loader();
  rawRecipeSourceCache.set(key, content);
  return content;
}

export function buildRecipeComponentReusePrompt(recipe, meta) {
  if (!meta) return buildRecipeAgentPrompt(recipe);
  return [
    `请直接复用 UI Design Lab 已按原帖精做好的零依赖单文件 React 组件「${meta.componentName}（${recipe.title}）」：`,
    `- 单文件源码路径：${meta.sourcePath}`,
    "- 特性：纯 React 单 .tsx 文件，样式、SVG 与弹簧/阻尼动效全内置，不依赖 Tailwind 或额外动画库，原生支持 .dark / data-theme=\"dark\"。",
    "- 请先读取该单文件源码并拷贝到我的项目组件目录，再按我的业务字段与回调要求调整数据（不要退回简陋替代写法）。",
    "",
    buildRecipeAgentPrompt(recipe)
  ].join("\n");
}

export function RecipeComponentPreview({ recipeId, compact = false }) {
  switch (recipeId) {
    case "travel-language-switcher":
      return (
        <TravelLanguageMenu
          defaultLanguage="ja"
          showQuickChips={!compact}
          autoCycle={compact}
          cycleInterval={2700}
        />
      );

    case "spring-micro-interactions":
      return <SpringMicroShowcase autoDemo={compact} />;

    case "apple-bento-widgets":
      return <AppleBentoWidgets autoDemo={compact} />;

    case "spiral-subscription-calendar":
      return <SpiralSubscriptionCalendar compact={compact} />;

    default:
      return null;
  }
}

export const recipeCategoryLabels = {
  "micro-interaction": "微交互",
  "widget-bento": "小组件墙",
  "tactile-pattern": "轻拟物交互",
  "motion-system": "弹簧动效",
  "wordmark": "品牌字标",
  "layout-pattern": "布局模式",
  "visual-style": "视觉风格"
};

export const recipeStatusLabels = {
  interactive: "可玩 Demo",
  "user-approved": "已定稿",
  reference: "视觉参考"
};

export function normalizeLegacyManifest(manifest, folderId) {
  if (manifest.schemaVersion === 2) {
    return manifest;
  }

  return {
    schemaVersion: 1,
    id: manifest.id ?? folderId,
    title: manifest.name ?? folderId,
    subtitle: manifest.id === "rounded-brush-wordmark" ? "Rounded Brush Wordmark" : "",
    category: manifest.category ?? "visual-style",
    status: manifest.approval?.status === "user-approved" ? "user-approved" : "reference",
    recordedOn: manifest.recordedOn ?? "",
    summary: manifest.description ?? "",
    tags: manifest.tags ?? ["艺术字标", "手写笔势", "正反例对照"],
    anatomy: manifest.anatomy ?? {
      carrier: "拉丁字母品牌字标（应用页头、网站品牌标识）",
      surface: "圆润端点、自然粗细变化、轻微右倾，不靠阴影或发光制造艺术感",
      trigger: "按新品牌名称重新生成字母结构与连笔，而非替换字体文件",
      motion: "静态品牌图形资产，需在 116px–156px 实际展示尺寸验收可读性"
    },
    promptSnippet:
      manifest.promptSnippet ??
      "为品牌名称设计一个圆润、流畅、有弹性的连笔手写艺术字标。采用有设计感的手写笔势：字母自然衔接，整体略向右倾，基线有轻微起伏；下行笔画适度饱满，上行和转接笔画稍细，保留清晰的粗细变化。收笔圆润，转弯顺滑，字母内部留出足够空间，避免连接处挤成一团。",
    avoid: manifest.avoid ?? [
      "避免厚重块状几何字与膨胀泡泡字",
      "避免均匀极细单线字，失去手写粗细节奏",
      "避免空心双线描边字或普通无衬线斜体"
    ],
    relatedTerms: manifest.relatedTerms ?? ["type-scale"],
    source: manifest.source ?? {
      author: "UI Design Lab（AppRoute 项目定稿）",
      handle: "",
      platform: "本项目原创生成",
      capturedOn: manifest.recordedOn ?? "",
      attributionNote: manifest.referencePolicy ?? "确认稿与反例均为本项目原创生成并留存验证记录，不随 npm 组件包分发。"
    },
    hasDemo: false,
    previewAsset: manifest.approval?.asset ?? manifest.assets?.[0]?.path ?? null,
    rejectedAssets: manifest.rejectedAssets ?? [
      { path: "assets/approute-rejected-block.png", label: "反例：厚重几何字", reason: "块面偏臃肿、缺少手写笔势。" },
      { path: "assets/approute-rejected-monoline.png", label: "反例：极细单线字", reason: "粗细均匀，缺少饱满下行笔画节奏。" },
      { path: "assets/approute-rejected-outline.png", label: "反例：空心轮廓字", reason: "更像技术描边，缺少刷写温度。" }
    ],
    notes: manifest.notes ?? "兼容原有 design-recipes v1 档案结构，完整历史与复用验证位于仓库 design-recipes/rounded-brush-wordmark/。"
  };
}

export function filterRecipes(recipes, { query = "", category = "all" } = {}) {
  const normalized = query.trim().toLowerCase();
  return recipes.filter((recipe) => {
    if (category !== "all" && recipe.category !== category) {
      return false;
    }
    if (!normalized) {
      return true;
    }
    const haystack = [
      recipe.id,
      recipe.title,
      recipe.subtitle,
      recipe.summary,
      recipe.promptSnippet,
      recipe.source?.author,
      recipe.source?.handle,
      recipe.source?.platform,
      ...(recipe.tags ?? []),
      ...(recipe.avoid ?? []),
      ...Object.values(recipe.anatomy ?? {})
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalized);
  });
}

export function buildRecipeAgentPrompt(recipe) {
  const avoidLines = (recipe.avoid ?? []).map((item) => `- ${item}`).join("\n");
  const sourceLine = recipe.source?.url
    ? `${recipe.source.author}${recipe.source.handle ? ` (${recipe.source.handle})` : ""} · ${recipe.source.url}`
    : `${recipe.source?.author ?? "UI Design Lab"}（${recipe.source?.platform ?? "原创案例"}）`;

  return [
    `请参考 UI Design Lab 案例「${recipe.title}」（ID: ${recipe.id}）来实现以下交互/视觉效果：`,
    "",
    `核心要求：${recipe.promptSnippet}`,
    "",
    "四要素拆解：",
    `- 载体形态：${recipe.anatomy.carrier}`,
    `- 表面材质：${recipe.anatomy.surface}`,
    `- 触发与状态：${recipe.anatomy.trigger}`,
    `- 动效手法：${recipe.anatomy.motion}`,
    "",
    "请避免：",
    avoidLines,
    "",
    `灵感来源：${sourceLine}`
  ].join("\n");
}

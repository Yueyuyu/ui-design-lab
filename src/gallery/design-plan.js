import { buildAgentInstruction } from "./agent-instructions.js";

export const emptyWords = { goal: "", termIds: [], languageId: null };
export const emptyPlan = { ...emptyWords, suiteId: null, kitId: null, effects: [] };

// 本机仅保留标识，显示名称、许可和源码位置均从本版本注册表重新解析。
export function normalizePlan(value, { suites, kits, terms, languages }) {
  const source = value ?? {};
  const suite = suites.find(item => item.id === source.suiteId && item.status !== "draft");
  const effects = new Map();
  if (Array.isArray(source.effects)) {
    for (const effect of source.effects) {
      if (typeof effect?.id !== "string" || !/^[a-z0-9-]+$/.test(effect.id)) continue;
      effects.set(effect.id, { id: effect.id, variant: effect.variant === "clean" ? "clean" : "classic" });
    }
  }
  const selected = Array.isArray(source.termIds) ? source.termIds : [];
  return {
    suiteId: suite?.id ?? null,
    kitId: kits.find(item => item.id === source.kitId && item.preferred === suite?.id)?.id ?? null,
    effects: [...effects.values()],
    termIds: [...new Set(selected.filter(id => terms.some(item => item.id === id)))],
    languageId: languages.find(item => item.id === source.languageId)?.id ?? null,
    goal: typeof source.goal === "string" ? source.goal : ""
  };
}

export function describeEffect({ id, variant }, { component, recipe, meta }) {
  if (component) {
    const clean = variant === "clean" && component.cleanPath;
    return { id, title: component.zhTitle, style: clean ? "Clean" : "Classic",
      path: "libraries/affectui/" + (clean || component.classicPath), summary: component.summary };
  }
  if (!recipe) return { id, title: "已失效的交互方案", missing: true };
  if (meta) return { id, title: recipe.title, path: meta.sourcePath, summary: recipe.summary };
  return { id, title: recipe.title, reference: true,
    path: "design-recipes/" + id + (recipe.schemaVersion === 2 ? "/recipe.json" : "/manifest.json"),
    summary: recipe.summary };
}

export function buildPlanInstruction({ suite, kit, effects, terms, language, goal }) {
  if (!suite || suite.status === "draft" || effects.some(item => item.missing)) return "";
  const parts = [goal.trim() && "项目需求\n" + goal.trim(), buildAgentInstruction({suite, kit})];
  if (effects.length) {
    const rows = effects.map(item => {
      const kind = item.reference ? "设计参考，无组件源码" : item.style ?? "还原组件";
      return "- " + item.title + "（" + kind + "） · " + item.path + "\n  " + item.summary;
    });
    parts.push(["局部交互与视觉参考", ...rows,
      "在接入指南对应的同一提交中读取以上路径。按需适配业务数据，保留源码许可与署名。非 React 项目按交互行为实现。"].join("\n"));
  }
  if (language) parts.push("补充风格参考 · " + language.name + "\n" + language.anchorPrompt +
    (language.avoidWhen ? "\n" + language.avoidWhen : "") + "\n风格冲突时以基础套系为准，不混用其他套系的组件或 Token。");
  if (terms.length) parts.push("界面与交互要求\n" + terms.map(item =>
    "- " + item.term + " · " + item.prompt + (item.avoid ? "\n  " + item.avoid : "")).join("\n"));
  parts.push("请验证主要操作、窄屏布局、键盘访问和减少动态效果偏好，说明验证结果和仍需确认的内容。");
  return parts.filter(Boolean).join("\n\n");
}

export function buildDockQuickPrompt({ suite, kit, effects, terms, language, goal }) {
  const full = buildPlanInstruction({ suite, kit, effects, terms, language, goal });
  if (full) return full;
  const parts = [goal.trim() && "项目需求\n" + goal.trim()];
  if (language) {
    parts.push("整体风格锚点 · " + language.name + "\n" + language.anchorPrompt);
  }
  if (effects.length) {
    parts.push([
      "复用单文件组件与交互参考",
      ...effects.filter(item => !item.missing).map(item =>
        `- ${item.title}（${item.reference ? "设计参考" : item.style ?? "单文件源码"}） · ${item.path}\n  ${item.summary}`
      )
    ].join("\n"));
  }
  if (terms.length) {
    parts.push("界面与微交互要求\n" + terms.map(term => `- ${term.term} · ${term.prompt}`).join("\n"));
  }
  return parts.filter(Boolean).join("\n\n");
}

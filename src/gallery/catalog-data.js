export const suiteStatusLabels = { stable: "稳定版", experimental: "预览版", draft: "开发中", deprecated: "已弃用" };

const aliases = new Map([
  ["暗色", "深色"], ["黑暗模式", "深色"], ["深色模式", "深色"], ["亮色", "浅色"],
  ["苹果", "apple"], ["聊天", "对话"], ["数据看板", "报表"], ["仪表盘", "报表"],
  ["管理系统", "企业后台"], ["管理后台", "企业后台"]
]);

export function filterSuites(suites, query) {
  const input = query.trim().toLocaleLowerCase();
  const normalized = aliases.get(input) ?? input;
  if (!normalized) return suites;
  return suites.filter((suite) => [
    suite.id, suite.displayName, suite.localizedName, suite.styleLabel,
    suite.description, suite.selection?.summary, suite.selection?.scenePreview?.title,
    ...(suite.modes ?? []).map(mode => mode === "light" ? "浅色" : "深色"),
    suiteStatusLabels[suite.status], ...(suite.tags ?? []), ...(suite.selection?.suitableFor ?? []),
  ].some((value) => value?.toLocaleLowerCase().includes(normalized)));
}

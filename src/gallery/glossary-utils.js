export function filterGlossaryTerms(terms, { query = "", category = "all" } = {}) {
  const normalized = query.trim().toLowerCase();
  return terms.filter((item) => {
    if (category !== "all" && item.category !== category) {
      return false;
    }
    if (!normalized) {
      return true;
    }
    const haystack = [item.id, item.term, item.en, item.plain, item.when, item.prompt, item.avoid]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalized);
  });
}

export function composeGlossaryPrompt({ selectedTerms = [], selectedLanguage = null, goal = "" }) {
  const lines = [];
  const trimmedGoal = goal.trim();
  if (trimmedGoal) {
    lines.push(`我要设计/改造一个界面：${trimmedGoal}`);
  } else {
    lines.push("请按以下 UI 设计方向与交互表达来实现这个界面：");
  }

  if (selectedLanguage) {
    lines.push("");
    lines.push(`整体设计语言锚点（${selectedLanguage.name}）：`);
    lines.push(selectedLanguage.anchorPrompt);
  }

  if (selectedTerms.length > 0) {
    lines.push("");
    lines.push("具体界面与交互要求：");
    for (const item of selectedTerms) {
      lines.push(`- 【${item.term} / ${item.en}】${item.prompt}`);
    }
  }

  const avoids = [
    ...(selectedLanguage?.avoidWhen ? [`注意边界：${selectedLanguage.avoidWhen}`] : []),
    ...selectedTerms.map((item) => item.avoid).filter(Boolean)
  ];

  if (avoids.length > 0) {
    lines.push("");
    lines.push("请避免以下问题：");
    for (const item of avoids) {
      lines.push(`- ${item}`);
    }
  }

  lines.push("");
  lines.push("请先给出结构清晰的交互原型或 2 个可选方向，确认骨架与手感后再补全细节。");
  return lines.join("\n");
}

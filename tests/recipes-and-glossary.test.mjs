import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import { constants } from "node:fs";
import { resolve } from "node:path";
import {
  buildRecipeAgentPrompt,
  filterRecipes,
  normalizeLegacyManifest
} from "../src/gallery/recipe-utils.js";
import { composeGlossaryPrompt, filterGlossaryTerms } from "../src/gallery/glossary-utils.js";

const root = process.cwd();
const recipesDir = resolve(root, "design-recipes");
const glossary = JSON.parse(await readFile(resolve(root, "src/glossary/terms.json"), "utf8"));

async function exists(target) {
  try {
    await access(target, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function loadAllRecipes() {
  const entries = await readdir(recipesDir, { withFileTypes: true });
  const list = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const dir = resolve(recipesDir, entry.name);
    if (await exists(resolve(dir, "recipe.json"))) {
      list.push(JSON.parse(await readFile(resolve(dir, "recipe.json"), "utf8")));
    } else if (await exists(resolve(dir, "manifest.json"))) {
      const legacy = JSON.parse(await readFile(resolve(dir, "manifest.json"), "utf8"));
      list.push(normalizeLegacyManifest(legacy, entry.name));
    }
  }
  return list;
}

test("收录全部 4 条 X 案例并兼容既有字标案例，出处与官方资源状态完整", async () => {
  const all = await loadAllRecipes();
  const byId = new Map(all.map((item) => [item.id, item]));

  for (const expected of [
    "spring-micro-interactions",
    "apple-bento-widgets",
    "spiral-subscription-calendar",
    "travel-language-switcher",
    "rounded-brush-wordmark"
  ]) {
    assert.ok(byId.has(expected), `缺少预期案例 ${expected}`);
  }

  const xRecipes = all.filter((item) => item.source?.platform === "X");
  assert.equal(xRecipes.length, 4);
  for (const item of xRecipes) {
    assert.match(item.source.url, /^https:\/\/x\.com\/.+\/status\/\d+$/);
    assert.ok(item.source.author && item.source.handle, `${item.id} 缺少作者标注`);
    assert.equal(item.hasDemo, false, `${item.id} 不应保留低配山寨手搓 Demo`);
    assert.ok(Array.isArray(item.resources) && item.resources.length >= 1, `${item.id} 应标明官方资源/源码状态`);
  }

  assert.ok(
    byId.get("travel-language-switcher").resources.some((r) => r.url === "https://uilibrary.dev/lab/countries" && r.kind === "live-demo")
  );
  assert.ok(
    byId.get("spring-micro-interactions").resources.some((r) => r.url === "https://uxdamini-skills.pages.dev/" && r.kind === "skill")
  );
});

test("方案检索与 AI 指令生成包含四要素拆解、避坑约束和来源标注", async () => {
  const all = await loadAllRecipes();
  const byHandle = filterRecipes(all, { query: "@ozkanhancioglu" });
  assert.equal(byHandle.length, 1);
  assert.equal(byHandle[0].id, "travel-language-switcher");

  const byCategory = filterRecipes(all, { category: "tactile-pattern" });
  assert.equal(byCategory.length, 1);
  assert.equal(byCategory[0].id, "spiral-subscription-calendar");

  const prompt = buildRecipeAgentPrompt(byHandle[0]);
  assert.match(prompt, /载体形态：/);
  assert.match(prompt, /动效手法：/);
  assert.match(prompt, /请避免：/);
  assert.match(prompt, /https:\/\/x\.com\/ozkanhancioglu\/status\/2135008599252582621/);
});

test("表达词典支持大白话检索、词袋拼装与方案库双向无死链", async () => {
  const all = await loadAllRecipes();
  const recipeIds = new Set(all.map((item) => item.id));
  const termIds = new Set(glossary.terms.map((item) => item.id));

  for (const recipe of all) {
    for (const termId of recipe.relatedTerms ?? []) {
      assert.ok(termIds.has(termId), `方案 ${recipe.id} 引用了无效词条 ${termId}`);
    }
  }
  for (const term of glossary.terms) {
    for (const recipeId of term.relatedRecipes ?? []) {
      assert.ok(recipeIds.has(recipeId), `词条 ${term.id} 引用了无效方案 ${recipeId}`);
    }
  }

  const hits = filterGlossaryTerms(glossary.terms, { query: "晃动" });
  assert.ok(hits.some((item) => item.id === "tabular-nums"));

  const composed = composeGlossaryPrompt({
    goal: "个人月度订阅管理面板",
    selectedLanguage: glossary.designLanguages[0],
    selectedTerms: glossary.terms.slice(0, 2)
  });
  assert.match(composed, /个人月度订阅管理面板/);
  assert.match(composed, /整体设计语言锚点/);
  assert.match(composed, /物理弹簧动效/);
  assert.match(composed, /高斯模糊交叉淡入/);
});

test("收录的 28 个 affectUI MIT 单文件组件及 17 个 Clean 变体与许可证文件均完整存在", async () => {
  const affectRoot = resolve(root, "libraries/affectui");
  const licenseText = await readFile(resolve(affectRoot, "LICENSE"), "utf8");
  assert.match(licenseText, /MIT License/);
  assert.match(licenseText, /Florian Höller/);

  const catalogSource = await readFile(resolve(root, "src/gallery/affectui-catalog.jsx"), "utf8");
  const classicPaths = [...catalogSource.matchAll(/classicPath:\s*"([^"]+)"/g)].map((m) => m[1]);
  const cleanPaths = [...catalogSource.matchAll(/cleanPath:\s*"([^"]+)"/g)].map((m) => m[1]);

  assert.equal(classicPaths.length, 28, "预期收录 28 个经典单文件组件");
  assert.equal(cleanPaths.length, 17, "预期收录 17 个 Clean 风格变体组件");

  for (const rel of [...classicPaths, ...cleanPaths]) {
    const abs = resolve(affectRoot, rel);
    assert.ok(await exists(abs), `缺少单文件组件：libraries/affectui/${rel}`);
    const content = await readFile(abs, "utf8");
    assert.ok(content.length > 200, `组件文件过短或为空：libraries/affectui/${rel}`);
    assert.match(content, /export\s+(function|const|class)/, `组件缺少有效导出：libraries/affectui/${rel}`);
  }
});

test("4 条 X 灵感方案均具备零外部依赖的单文件还原组件（libraries/recipes/*.tsx）", async () => {
  const expectedFiles = [
    ["libraries/recipes/travel-language-menu.tsx", "TravelLanguageMenu"],
    ["libraries/recipes/spring-micro-showcase.tsx", "SpringMicroShowcase"],
    ["libraries/recipes/apple-bento-widgets.tsx", "AppleBentoWidgets"],
    ["libraries/recipes/spiral-subscription-calendar.tsx", "SpiralSubscriptionCalendar"]
  ];

  for (const [relPath, exportName] of expectedFiles) {
    const abs = resolve(root, relPath);
    assert.ok(await exists(abs), `缺少单文件还原组件：${relPath}`);
    const content = await readFile(abs, "utf8");
    assert.ok(content.includes(`export function ${exportName}`), `${relPath} 缺少导出 ${exportName}`);
    assert.match(content, /<style\s+href=/, `${relPath} 应内联自包含 <style href=...> 样式`);
    const imports = [...content.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);
    assert.deepEqual(imports, ["react"], `${relPath} 应保持零第三方依赖（仅允许 import from "react"）`);
  }
});

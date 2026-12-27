#!/usr/bin/env node
import { access, readFile, readdir } from "node:fs/promises";
import { constants } from "node:fs";
import { resolve } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import { normalizeLegacyManifest } from "../src/gallery/recipe-utils.js";

const root = process.cwd();
const recipesDir = resolve(root, "design-recipes");
const glossaryPath = resolve(root, "src/glossary/terms.json");
const schemaPath = resolve(root, "schemas/recipe.schema.json");
const systemsDir = resolve(root, "systems");

async function exists(target) {
  try {
    await access(target, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

const recipeSchema = JSON.parse(await readFile(schemaPath, "utf8"));
const validateRecipeSchema = new Ajv2020({ allErrors: true, strict: false }).compile(recipeSchema);
const glossary = JSON.parse(await readFile(glossaryPath, "utf8"));

if (!Array.isArray(glossary.categories) || glossary.categories.length === 0) {
  throw new Error("src/glossary/terms.json 缺少 categories");
}
if (!Array.isArray(glossary.terms) || glossary.terms.length < 10) {
  throw new Error("src/glossary/terms.json 词条数量不足");
}
if (!Array.isArray(glossary.designLanguages) || glossary.designLanguages.length < 4) {
  throw new Error("src/glossary/terms.json 缺少设计语言速查卡");
}

const categoryIds = new Set(glossary.categories.map((item) => item.id));
const termIds = new Set();
for (const term of glossary.terms) {
  for (const field of ["id", "category", "term", "en", "plain", "when", "prompt"]) {
    if (!term[field] || typeof term[field] !== "string") {
      throw new Error(`词条 ${term.id ?? "(unnamed)"} 缺少必填字段 ${field}`);
    }
  }
  if (!categoryIds.has(term.category)) {
    throw new Error(`词条 ${term.id} 引用了未知分类 ${term.category}`);
  }
  if (termIds.has(term.id)) {
    throw new Error(`词条 ID 重复：${term.id}`);
  }
  termIds.add(term.id);
}

const entries = await readdir(recipesDir, { withFileTypes: true });
const recipeIds = new Set();
const summaries = [];

for (const entry of entries) {
  if (!entry.isDirectory()) {
    continue;
  }
  const dir = resolve(recipesDir, entry.name);
  const v2Path = resolve(dir, "recipe.json");
  const v1Path = resolve(dir, "manifest.json");
  let recipe;
  if (await exists(v2Path)) {
    const raw = JSON.parse(await readFile(v2Path, "utf8"));
    if (!validateRecipeSchema(raw)) {
      throw new Error(`${entry.name}/recipe.json schema 校验失败: ${JSON.stringify(validateRecipeSchema.errors)}`);
    }
    recipe = raw;
  } else if (await exists(v1Path)) {
    const raw = JSON.parse(await readFile(v1Path, "utf8"));
    recipe = normalizeLegacyManifest(raw, entry.name);
  } else {
    throw new Error(`design-recipes/${entry.name} 既缺少 recipe.json 也缺少 manifest.json`);
  }

  if (recipe.id !== entry.name) {
    throw new Error(`design-recipes/${entry.name} 的 id (${recipe.id}) 必须与目录同名`);
  }
  if (recipeIds.has(recipe.id)) {
    throw new Error(`方案 ID 重复：${recipe.id}`);
  }
  recipeIds.add(recipe.id);

  if (recipe.hasDemo && !(await exists(resolve(dir, "Demo.jsx")))) {
    throw new Error(`${recipe.id}: 声明了 hasDemo=true 但缺少 Demo.jsx`);
  }
  if (recipe.media && !(await exists(resolve(dir, recipe.media)))) {
    throw new Error(`${recipe.id}: media 不存在 (${recipe.media})`);
  }
  if (recipe.previewAsset && !(await exists(resolve(dir, recipe.previewAsset)))) {
    throw new Error(`${recipe.id}: previewAsset 不存在 (${recipe.previewAsset})`);
  }
  for (const rejected of recipe.rejectedAssets ?? []) {
    if (!(await exists(resolve(dir, rejected.path)))) {
      throw new Error(`${recipe.id}: rejectedAsset 不存在 (${rejected.path})`);
    }
  }
  for (const termId of recipe.relatedTerms ?? []) {
    if (!termIds.has(termId)) {
      throw new Error(`${recipe.id}: relatedTerms 引用了不存在的词条 ${termId}`);
    }
  }

  const demoTag = recipe.hasDemo ? "可玩 Demo" : "静态方案";
  const sourceTag = recipe.source?.handle || recipe.source?.author || "未标注";
  summaries.push(`${recipe.id} (${demoTag} · 来源: ${sourceTag})`);
}

if (recipeIds.size === 0) {
  throw new Error("design-recipes/ 下没有发现任何方案");
}

for (const term of glossary.terms) {
  for (const recipeId of term.relatedRecipes ?? []) {
    if (!recipeIds.has(recipeId)) {
      throw new Error(`词条 ${term.id} 引用了不存在的方案 ${recipeId}`);
    }
  }
}

const suiteFolders = new Set(
  (await readdir(systemsDir, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name)
);

for (const lang of glossary.designLanguages) {
  if (lang.suiteId && !suiteFolders.has(lang.suiteId)) {
    throw new Error(`设计语言 ${lang.id} 指向不存在的套系 ${lang.suiteId}`);
  }
  for (const recipeId of lang.relatedRecipes ?? []) {
    if (!recipeIds.has(recipeId)) {
      throw new Error(`设计语言 ${lang.id} 引用了不存在的方案 ${recipeId}`);
    }
  }
}

console.log(`方案库与表达词典校验通过（${recipeIds.size} 条方案 · ${termIds.size} 个词条 · ${glossary.designLanguages.length} 套设计语言速查）：`);
for (const line of summaries) {
  console.log(`- ${line}`);
}

import { normalizeLegacyManifest } from "../gallery/recipe-utils.js";

const v2Modules = import.meta.glob("../../design-recipes/*/recipe.json", {
  eager: true,
  import: "default"
});

const v1Modules = import.meta.glob("../../design-recipes/*/manifest.json", {
  eager: true,
  import: "default"
});

const demoLoaders = import.meta.glob("../../design-recipes/*/Demo.jsx");

const assetUrls = import.meta.glob("../../design-recipes/*/assets/*.{png,jpg,jpeg,webp,svg,gif,mp4,webm}", {
  eager: true,
  query: "?url",
  import: "default"
});

function resolveFolderId(filePath) {
  return filePath.match(/design-recipes\/([^/]+)\//)?.[1] ?? "";
}

function resolveRecipeAsset(recipeId, relativePath) {
  if (!relativePath) {
    return null;
  }
  const normalized = relativePath.replaceAll("\\", "/").replace(/^\.\//, "");
  const suffix = `/design-recipes/${recipeId}/${normalized}`;
  const entry = Object.entries(assetUrls).find(([path]) => path.endsWith(suffix));
  return entry?.[1] ?? null;
}

const rawMap = new Map();

for (const [path, manifest] of Object.entries(v1Modules)) {
  const id = resolveFolderId(path);
  rawMap.set(id, normalizeLegacyManifest(manifest, id));
}

for (const [path, recipe] of Object.entries(v2Modules)) {
  const id = resolveFolderId(path);
  rawMap.set(id, recipe);
}

const statusRank = { interactive: 0, "user-approved": 2, reference: 1 };

function resourceBoost(recipe) {
  const kinds = new Set((recipe.resources ?? []).map((item) => item.kind));
  if (kinds.has("live-demo") || kinds.has("source-code")) return 0;
  if (kinds.has("skill")) return 1;
  return 2;
}

export const recipes = [...rawMap.values()]
  .map((recipe) => {
    const demoKey = `../../design-recipes/${recipe.id}/Demo.jsx`;
    const mediaUrl = resolveRecipeAsset(recipe.id, recipe.media);
    const mediaKind = recipe.media && /\.(?:mp4|webm)$/i.test(recipe.media) ? "video" : mediaUrl ? "image" : null;
    return {
      ...recipe,
      mediaUrl,
      mediaKind,
      previewUrl: resolveRecipeAsset(recipe.id, recipe.previewAsset),
      rejectedPreviews: (recipe.rejectedAssets ?? []).map((item) => ({
        ...item,
        url: resolveRecipeAsset(recipe.id, item.path)
      })),
      loadDemo: recipe.hasDemo ? demoLoaders[demoKey] ?? null : null
    };
  })
  .sort((left, right) => {
    const rankDiff = (statusRank[left.status] ?? 9) - (statusRank[right.status] ?? 9);
    if (rankDiff !== 0) return rankDiff;
    const boostDiff = resourceBoost(left) - resourceBoost(right);
    if (boostDiff !== 0) return boostDiff;
    return (right.recordedOn ?? "").localeCompare(left.recordedOn ?? "") || left.id.localeCompare(right.id);
  });

export function getRecipeById(id) {
  return recipes.find((recipe) => recipe.id === id) ?? null;
}

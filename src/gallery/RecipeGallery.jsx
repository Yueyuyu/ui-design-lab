import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpenText,
  MagnifyingGlass,
  Sparkle,
  WarningCircle,
  X
} from "@phosphor-icons/react";
import { recipes } from "../registry/recipes.js";
import { getTermById } from "../registry/glossary.js";
import {
  buildRecipeAgentPrompt,
  filterRecipes,
  recipeCategoryLabels,
  recipeStatusLabels
} from "./recipe-utils.js";
import { PublicCopyButton } from "./PublicCopyButton.jsx";
import { PublicPageHeading } from "./PublicPageHeading.jsx";
import { LoadBoundary } from "./LoadBoundary.jsx";
import "./public-pages.css";
import "./recipes.css";

const demoComponentCache = new Map();

function getLazyDemo(recipe) {
  if (!recipe.loadDemo) return null;
  if (!demoComponentCache.has(recipe.id)) {
    demoComponentCache.set(recipe.id, lazy(recipe.loadDemo));
  }
  return demoComponentCache.get(recipe.id);
}

function RecipeStage({ recipe }) {
  const LazyDemo = getLazyDemo(recipe);
  const [showRejected, setShowRejected] = useState(false);

  if (LazyDemo) {
    return (
      <div className="recipe-card__stage">
        <LoadBoundary>
          <Suspense fallback={<div className="recipe-stage-loading" role="status">正在加载交互演示…</div>}>
            <LazyDemo />
          </Suspense>
        </LoadBoundary>
      </div>
    );
  }

  return (
    <div className="recipe-card__stage recipe-card__stage--static">
      {recipe.previewUrl ? (
        <figure className="recipe-static-preview">
          <img src={recipe.previewUrl} alt={`${recipe.title} 确认定稿`} loading="lazy" />
          <figcaption>已确认基准稿 · 实际品牌复用需对照正反例验收</figcaption>
        </figure>
      ) : (
        <div className="recipe-stage-loading">暂无可视化预览</div>
      )}

      {recipe.rejectedPreviews?.length > 0 && (
        <div className="recipe-rejected">
          <button
            type="button"
            className="public-button public-button--small"
            aria-expanded={showRejected}
            onClick={() => setShowRejected((value) => !value)}
          >
            {showRejected ? "收起反例对照" : `查看 ${recipe.rejectedPreviews.length} 组反例对照`}
          </button>
          {showRejected && (
            <div className="recipe-rejected__grid">
              {recipe.rejectedPreviews.map((item) => (
                <figure key={item.path} className="recipe-rejected__item">
                  {item.url ? <img src={item.url} alt={item.label} loading="lazy" /> : null}
                  <figcaption>
                    <strong>{item.label}</strong>
                    <span>{item.reason}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RecipeCard({ recipe, focused, onNotify }) {
  const [promptOpen, setPromptOpen] = useState(focused);
  const agentPrompt = useMemo(() => buildRecipeAgentPrompt(recipe), [recipe]);
  const linkedTerms = useMemo(
    () => (recipe.relatedTerms ?? []).map((termId) => getTermById(termId)).filter(Boolean),
    [recipe.relatedTerms]
  );

  return (
    <article
      className={`recipe-card ${focused ? "is-focused" : ""}`}
      data-recipe-id={recipe.id}
      id={`recipe-${recipe.id}`}
    >
      <div className="recipe-card__layout">
        <RecipeStage recipe={recipe} />

        <div className="recipe-card__info">
          <div className="recipe-card__badges">
            <span className="recipe-badge" data-status={recipe.status}>
              <Sparkle size={13} weight="fill" aria-hidden="true" />
              {recipeStatusLabels[recipe.status] ?? recipe.status}
            </span>
            <span className="recipe-badge recipe-badge--category">
              {recipeCategoryLabels[recipe.category] ?? recipe.category}
            </span>
            <span className="recipe-card__date">收录于 {recipe.recordedOn}</span>
          </div>

          <header className="recipe-card__header">
            <h2>{recipe.title}</h2>
            {recipe.subtitle ? <p className="recipe-card__subtitle">{recipe.subtitle}</p> : null}
            <p className="recipe-card__summary">{recipe.summary}</p>
          </header>

          {/* 原始来源标注 */}
          <div className="recipe-source">
            <div className="recipe-source__row">
              <strong>来源出处</strong>
              <span>
                {recipe.source.author}
                {recipe.source.handle ? ` (${recipe.source.handle})` : ""} · {recipe.source.platform}
              </span>
              {recipe.source.url ? (
                <a
                  className="recipe-source__link"
                  href={recipe.source.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  查看原帖 <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              ) : null}
            </div>
            {recipe.source.postExcerpt ? (
              <blockquote className="recipe-source__excerpt">“{recipe.source.postExcerpt}”</blockquote>
            ) : null}
            <p className="recipe-source__note">{recipe.source.attributionNote}</p>
          </div>

          {/* 四要素拆解 */}
          <dl className="recipe-anatomy">
            <div>
              <dt>载体形态</dt>
              <dd>{recipe.anatomy.carrier}</dd>
            </div>
            <div>
              <dt>表面材质</dt>
              <dd>{recipe.anatomy.surface}</dd>
            </div>
            <div>
              <dt>触发与状态</dt>
              <dd>{recipe.anatomy.trigger}</dd>
            </div>
            <div>
              <dt>动效手法</dt>
              <dd>{recipe.anatomy.motion}</dd>
            </div>
          </dl>

          {/* 避坑反面清单 */}
          {recipe.avoid?.length > 0 && (
            <div className="recipe-avoid">
              <span>
                <WarningCircle size={15} weight="bold" aria-hidden="true" />
                不要这样做
              </span>
              <ul>
                {recipe.avoid.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {/* 关联表达词典 */}
          {linkedTerms.length > 0 && (
            <div className="recipe-terms">
              <span className="recipe-terms__label">
                <BookOpenText size={15} aria-hidden="true" />
                涉及高频词：
              </span>
              <div className="recipe-terms__chips">
                {linkedTerms.map((term) => (
                  <a key={term.id} href={`#/glossary/${term.id}`} className="recipe-term-chip">
                    {term.term}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* 一键复制 AI 描述 */}
          <div className="recipe-prompt-box">
            <div className="recipe-prompt-box__head">
              <div>
                <strong>发给 AI 复刻这段效果</strong>
                <small>包含四要素拆解、避坑约束与来源说明</small>
              </div>
              <div className="recipe-prompt-box__actions">
                <button
                  type="button"
                  className="public-button public-button--small"
                  aria-expanded={promptOpen}
                  onClick={() => setPromptOpen((value) => !value)}
                >
                  {promptOpen ? "收起指令" : "展开指令"}
                </button>
                <PublicCopyButton
                  text={agentPrompt}
                  label={`复制 ${recipe.title} 的 AI 指令`}
                  onCopy={() => onNotify?.(`已复制「${recipe.title}」的 AI 描述`)}
                />
              </div>
            </div>
            {promptOpen && <pre className="recipe-prompt-box__code">{agentPrompt}</pre>}
          </div>
        </div>
      </div>
    </article>
  );
}

export function RecipeGallery({ recipeId = null, onNotify }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  useEffect(() => {
    if (!recipeId) return;
    setQuery("");
    setCategory("all");
    window.requestAnimationFrame(() => {
      document.getElementById(`recipe-${recipeId}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  }, [recipeId]);

  const categories = useMemo(() => {
    const counts = new Map();
    for (const item of recipes) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }
    return [
      { id: "all", label: "全部方案", count: recipes.length },
      ...[...counts.entries()].map(([id, count]) => ({
        id,
        label: recipeCategoryLabels[id] ?? id,
        count
      }))
    ];
  }, []);

  const visibleRecipes = useMemo(() => {
    if (recipeId) {
      const target = recipes.find((item) => item.id === recipeId);
      if (target) return [target];
    }
    return filterRecipes(recipes, { query, category });
  }, [recipeId, query, category]);

  return (
    <main className="public-page public-container recipes-page">
      <PublicPageHeading
        id="recipes-title"
        title="交互与视觉方案库"
        description="轻量收录值得复用的微交互、动效手感与视觉模式。每个案例保留原始出处、四要素拆解与可直接喂给 AI 的描述。"
      />

      {recipeId ? (
        <div className="recipes-focused-bar">
          <a href="#/recipes" className="public-button public-button--small">
            <ArrowLeft size={15} aria-hidden="true" />
            返回全部 {recipes.length} 条方案
          </a>
          <a href="#/glossary" className="public-text-link">
            去表达词典自由拼装需求 <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
      ) : (
        <div className="recipes-toolbar">
          <div className="recipes-pills" role="group" aria-label="按分类筛选方案">
            {categories.map((item) => (
              <button
                key={item.id}
                type="button"
                className="recipes-pill"
                aria-pressed={category === item.id}
                onClick={() => setCategory(item.id)}
              >
                <span>{item.label}</span>
                <small>{item.count}</small>
              </button>
            ))}
          </div>

          <label className="catalog-search recipes-search">
            <MagnifyingGlass size={20} aria-hidden="true" />
            <input
              aria-label="搜索交互方案"
              placeholder="搜关键词、作者、动效手法…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query ? (
              <button type="button" aria-label="清除方案搜索" onClick={() => setQuery("")}>
                <X size={16} aria-hidden="true" />
              </button>
            ) : null}
          </label>
        </div>
      )}

      {visibleRecipes.length > 0 ? (
        <div className="recipes-list">
          {visibleRecipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              focused={recipeId === recipe.id}
              onNotify={onNotify}
            />
          ))}
        </div>
      ) : (
        <div className="catalog-empty">
          <h2>没有找到匹配的方案</h2>
          <p>试试搜索“弹簧”“日历”“模糊”“Bento”或切换分类。</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
            }}
          >
            重置筛选
          </button>
        </div>
      )}

      <footer className="catalog-footer">
        <p>
          新增灵感只需在 <code>design-recipes/&lt;id&gt;/</code> 写入轻量化 <code>recipe.json</code>（可选附带 <code>Demo.jsx</code>），页面自动发现收录。
        </p>
        <a href="#/glossary">
          用表达词典拼装 UI 需求 <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </footer>
    </main>
  );
}

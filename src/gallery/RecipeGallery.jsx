import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowCounterClockwise,
  ArrowUpRight,
  BookOpenText,
  FilmStrip,
  HandTap,
  MagnifyingGlass,
  Pause,
  Play,
  SlidersHorizontal,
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

function useLocalRecipeMedia() {
  const [mediaMap, setMediaMap] = useState({});

  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;
    let active = true;
    fetch("/__recipe-media__/index.json")
      .then((response) => (response.ok ? response.json() : {}))
      .then((data) => {
        if (active && data && typeof data === "object") {
          setMediaMap(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return mediaMap;
}

function LoopVideoFrame({ src, playing, title }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) return;
    if (playing) {
      node.play?.().catch(() => {});
    } else {
      node.pause?.();
    }
  }, [playing, src]);

  return (
    <video
      ref={videoRef}
      className="recipe-media-video"
      src={src}
      autoPlay={playing}
      loop
      muted
      playsInline
      aria-label={`${title} 动图循环预览`}
    />
  );
}

function RecipeTile({ recipe, localMedia, globalAutoPlay, onOpenDetail, onNotify }) {
  const LazyDemo = getLazyDemo(recipe);
  const agentPrompt = useMemo(() => buildRecipeAgentPrompt(recipe), [recipe]);
  const videoOrGif = localMedia ?? (recipe.mediaUrl ? { url: recipe.mediaUrl, kind: recipe.mediaKind } : null);

  const [mode, setMode] = useState(() => (videoOrGif ? "media" : LazyDemo ? "demo" : "static"));
  const [userPaused, setUserPaused] = useState(false);
  const [userTookOver, setUserTookOver] = useState(false);

  useEffect(() => {
    if (localMedia && !userTookOver) {
      setMode("media");
    }
  }, [localMedia, userTookOver]);

  const isPlaying = globalAutoPlay && !userPaused && !userTookOver;

  const handleInteract = () => {
    if (!userTookOver) {
      setUserTookOver(true);
    }
  };

  const togglePlay = () => {
    if (userTookOver) {
      setUserTookOver(false);
      setUserPaused(false);
      return;
    }
    setUserPaused((value) => !value);
  };

  const canPlayPause = mode === "demo" || (mode === "media" && videoOrGif?.kind === "video");

  return (
    <article className="recipe-tile" data-recipe-id={recipe.id} id={`recipe-${recipe.id}`}>
      <div className="recipe-frame" data-mode={mode}>
        <div className="recipe-frame__hud">
          <span className={`recipe-frame__pill ${isPlaying ? "is-live" : ""}`}>
            {mode === "media" ? (
              <>
                <FilmStrip size={13} weight="fill" aria-hidden="true" />
                <span>{videoOrGif?.kind === "video" && !isPlaying ? "动图已暂停" : "动图循环"}</span>
              </>
            ) : mode === "demo" ? (
              userTookOver ? (
                <>
                  <HandTap size={13} weight="fill" aria-hidden="true" />
                  <span>手动试玩中</span>
                </>
              ) : isPlaying ? (
                <>
                  <i className="recipe-live-dot" aria-hidden="true" />
                  <span>动图演示 · 点击可直接互动</span>
                </>
              ) : (
                <>
                  <HandTap size={13} aria-hidden="true" />
                  <span>已暂停 · 可直接点击互动</span>
                </>
              )
            ) : (
              <>
                <Sparkle size={13} weight="fill" aria-hidden="true" />
                <span>{recipeStatusLabels[recipe.status] ?? "静态基准稿"}</span>
              </>
            )}
          </span>

          <div className="recipe-frame__tools">
            {videoOrGif && LazyDemo && (
              <button
                type="button"
                className="recipe-hud-btn"
                onClick={() => {
                  const next = mode === "media" ? "demo" : "media";
                  setMode(next);
                  setUserTookOver(next === "demo");
                }}
              >
                {mode === "media" ? "切到试玩" : "切回动图"}
              </button>
            )}

            {canPlayPause && (
              <button
                type="button"
                className="recipe-hud-icon"
                aria-label={
                  userTookOver
                    ? `恢复 ${recipe.title} 自动演示`
                    : isPlaying
                      ? `暂停 ${recipe.title} 自动演示`
                      : `播放 ${recipe.title} 自动演示`
                }
                title={userTookOver ? "恢复自动演示" : isPlaying ? "暂停演示" : "开始自动演示"}
                onClick={togglePlay}
              >
                {userTookOver ? (
                  <ArrowCounterClockwise size={14} weight="bold" aria-hidden="true" />
                ) : isPlaying ? (
                  <Pause size={14} weight="fill" aria-hidden="true" />
                ) : (
                  <Play size={14} weight="fill" aria-hidden="true" />
                )}
              </button>
            )}

            <button
              type="button"
              className="recipe-hud-btn"
              onClick={() => onOpenDetail(recipe.id)}
              aria-label={`查看 ${recipe.title} 拆解与指令`}
            >
              <SlidersHorizontal size={13} weight="bold" aria-hidden="true" />
              <span>拆解</span>
            </button>
          </div>
        </div>

        <div className="recipe-frame__viewport">
          {mode === "media" && videoOrGif ? (
            videoOrGif.kind === "video" ? (
              <LoopVideoFrame src={videoOrGif.url} playing={isPlaying} title={recipe.title} />
            ) : (
              <img className="recipe-media-gif" src={videoOrGif.url} alt={`${recipe.title} 动图预览`} loading="lazy" />
            )
          ) : mode === "demo" && LazyDemo ? (
            <div className="recipe-frame__demo-slot">
              <LoadBoundary>
                <Suspense fallback={<div className="recipe-stage-loading" role="status">正在加载动图演示…</div>}>
                  <LazyDemo autoPlay={isPlaying} onInteract={handleInteract} />
                </Suspense>
              </LoadBoundary>
            </div>
          ) : (
            <div className="recipe-frame__static-slot">
              {recipe.previewUrl ? (
                <img src={recipe.previewUrl} alt={`${recipe.title} 确认定稿`} loading="lazy" />
              ) : (
                <div className="recipe-stage-loading">暂无可视化预览</div>
              )}
            </div>
          )}
        </div>
      </div>

      <footer className="recipe-tile__bar">
        <div className="recipe-tile__meta">
          <div className="recipe-tile__title-row">
            <button type="button" className="recipe-tile__title" onClick={() => onOpenDetail(recipe.id)}>
              <h2>{recipe.title}</h2>
            </button>
            <span className="recipe-tile__cat">{recipeCategoryLabels[recipe.category] ?? recipe.category}</span>
          </div>
          <div className="recipe-tile__source">
            <span>
              {recipe.source.author}
              {recipe.source.handle ? ` (${recipe.source.handle})` : ""} · {recipe.source.platform}
            </span>
            {recipe.source.url ? (
              <a className="recipe-source__link" href={recipe.source.url} target="_blank" rel="noreferrer">
                查看原帖 <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </div>

        <div className="recipe-tile__actions">
          <button
            type="button"
            className="public-button public-button--small"
            onClick={() => onOpenDetail(recipe.id)}
          >
            拆解
          </button>
          <PublicCopyButton
            text={agentPrompt}
            label={`复制 ${recipe.title} 的 AI 指令`}
            onCopy={() => onNotify?.(`已复制「${recipe.title}」的 AI 描述`)}
          />
        </div>
      </footer>
    </article>
  );
}

function RecipeDetailDrawer({ recipe, onClose, onNotify }) {
  const agentPrompt = useMemo(() => (recipe ? buildRecipeAgentPrompt(recipe) : ""), [recipe]);
  const linkedTerms = useMemo(
    () => (recipe?.relatedTerms ?? []).map((termId) => getTermById(termId)).filter(Boolean),
    [recipe]
  );

  useEffect(() => {
    if (!recipe) return undefined;
    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [recipe, onClose]);

  if (!recipe) return null;

  return (
    <div className="recipe-drawer-layer" role="dialog" aria-modal="true" aria-labelledby="recipe-drawer-title">
      <div className="recipe-drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside className="recipe-drawer">
        <header className="recipe-drawer__head">
          <div>
            <div className="recipe-drawer__badges">
              <span className="recipe-badge" data-status={recipe.status}>
                <Sparkle size={13} weight="fill" aria-hidden="true" />
                {recipeStatusLabels[recipe.status] ?? recipe.status}
              </span>
              <span className="recipe-badge recipe-badge--category">
                {recipeCategoryLabels[recipe.category] ?? recipe.category}
              </span>
              <span className="recipe-drawer__date">收录于 {recipe.recordedOn}</span>
            </div>
            <h2 id="recipe-drawer-title">{recipe.title}</h2>
            {recipe.subtitle ? <p className="recipe-drawer__subtitle">{recipe.subtitle}</p> : null}
          </div>
          <button type="button" className="recipe-drawer__close" aria-label="关闭方案拆解" onClick={onClose}>
            <X size={20} weight="bold" aria-hidden="true" />
          </button>
        </header>

        <div className="recipe-drawer__body">
          <p className="recipe-drawer__summary">{recipe.summary}</p>

          <section className="recipe-source">
            <div className="recipe-source__row">
              <strong>来源出处</strong>
              <span>
                {recipe.source.author}
                {recipe.source.handle ? ` (${recipe.source.handle})` : ""} · {recipe.source.platform}
              </span>
              {recipe.source.url ? (
                <a className="recipe-source__link" href={recipe.source.url} target="_blank" rel="noreferrer">
                  查看原帖 <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              ) : null}
            </div>
            {recipe.source.postExcerpt ? (
              <blockquote className="recipe-source__excerpt">“{recipe.source.postExcerpt}”</blockquote>
            ) : null}
            <p className="recipe-source__note">{recipe.source.attributionNote}</p>
          </section>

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

          {recipe.rejectedPreviews?.length > 0 && (
            <div className="recipe-rejected">
              <strong>反例对照</strong>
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
            </div>
          )}

          {linkedTerms.length > 0 && (
            <div className="recipe-terms">
              <span className="recipe-terms__label">
                <BookOpenText size={15} aria-hidden="true" />
                涉及高频词：
              </span>
              <div className="recipe-terms__chips">
                {linkedTerms.map((term) => (
                  <a key={term.id} href={`#/glossary/${term.id}`} className="recipe-term-chip" onClick={onClose}>
                    {term.term}
                  </a>
                ))}
              </div>
            </div>
          )}

          <div className="recipe-prompt-box">
            <div className="recipe-prompt-box__head">
              <div>
                <strong>发给 AI 复刻这段效果</strong>
                <small>包含四要素拆解、避坑约束与来源说明</small>
              </div>
              <PublicCopyButton
                text={agentPrompt}
                label={`复制 ${recipe.title} 的完整指令`}
                onCopy={() => onNotify?.(`已复制「${recipe.title}」的 AI 描述`)}
              />
            </div>
            <pre className="recipe-prompt-box__code">{agentPrompt}</pre>
          </div>

          <p className="recipe-local-tip">
            本机替换原帖动图：将 <code>{recipe.id}.mp4</code> / <code>.webm</code> / <code>.gif</code> 放入{" "}
            <code>.local-cache/recipe-media/</code>，刷新即自动以无声动图框循环播放（不提交至公开仓库）。
          </p>
        </div>
      </aside>
    </div>
  );
}

export function RecipeGallery({ recipeId = null, onNotify }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [globalAutoPlay, setGlobalAutoPlay] = useState(true);
  const [drawerRecipeId, setDrawerRecipeId] = useState(recipeId);
  const localMediaMap = useLocalRecipeMedia();

  useEffect(() => {
    if (recipeId) {
      setQuery("");
      setCategory("all");
      setDrawerRecipeId(recipeId);
      window.requestAnimationFrame(() => {
        document.getElementById(`recipe-${recipeId}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
      });
    } else {
      setDrawerRecipeId(null);
    }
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

  const visibleRecipes = useMemo(
    () => filterRecipes(recipes, { query, category }),
    [query, category]
  );

  const activeDrawerRecipe = useMemo(
    () => (drawerRecipeId ? recipes.find((item) => item.id === drawerRecipeId) ?? null : null),
    [drawerRecipeId]
  );

  const closeDrawer = () => {
    setDrawerRecipeId(null);
    if (recipeId) {
      window.history.replaceState(null, "", "#/recipes");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    }
  };

  return (
    <main className="public-page public-container recipes-page">
      <PublicPageHeading
        id="recipes-title"
        title="交互与视觉方案库"
        description="像逛动图墙一样浏览微交互与视觉灵感——画框自动循环演示，点击即可亲自试玩或展开右侧拆解与 AI 描述。"
      />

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

        <div className="recipes-toolbar__right">
          <button
            type="button"
            className="public-button public-button--small recipes-autoplay-btn"
            aria-pressed={globalAutoPlay}
            onClick={() => setGlobalAutoPlay((value) => !value)}
          >
            {globalAutoPlay ? <Pause size={15} weight="fill" aria-hidden="true" /> : <Play size={15} weight="fill" aria-hidden="true" />}
            <span>{globalAutoPlay ? "暂停全墙演示" : "恢复自动演示"}</span>
          </button>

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
      </div>

      {visibleRecipes.length > 0 ? (
        <div className="recipes-wall">
          {visibleRecipes.map((recipe) => (
            <RecipeTile
              key={recipe.id}
              recipe={recipe}
              localMedia={localMediaMap[recipe.id] ?? null}
              globalAutoPlay={globalAutoPlay}
              onOpenDetail={setDrawerRecipeId}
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
          支持双模片源：将 <code>&lt;id&gt;.mp4/.webm/.gif</code> 放入本机 <code>.local-cache/recipe-media/</code> 即可直接以无声动图框循环播放，也可保留原创交互 Demo 自动演示。
        </p>
        <a href="#/glossary">
          用表达词典拼装 UI 需求 <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </footer>

      <RecipeDetailDrawer recipe={activeDrawerRecipe} onClose={closeDrawer} onNotify={onNotify} />
    </main>
  );
}

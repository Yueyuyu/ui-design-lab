import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowsOutSimple,
  ArrowUpRight,
  BookOpenText,
  Code,
  FilmStrip,
  MagnifyingGlass,
  Pause,
  Play,
  Sparkle,
  UploadSimple,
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

const RESOURCE_KIND_LABELS = {
  "live-demo": "官方在线体验",
  "source-code": "免费源码",
  skill: "免费 Skill",
  product: "关联产品"
};

const ACCEPT_MEDIA = ".mp4,.webm,.mov,.gif,.webp,.png,.jpg,.jpeg";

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

  const refresh = useCallback(() => {
    if (!import.meta.env.DEV) return;
    fetch("/__recipe-media__/index.json")
      .then((response) => (response.ok ? response.json() : {}))
      .then((data) => {
        if (data && typeof data === "object") {
          setMediaMap(data);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const uploadMedia = useCallback(async (recipeId, file) => {
    const extMatch = /\.(mp4|webm|mov|gif|webp|png|jpg|jpeg)$/i.exec(file.name);
    if (!extMatch) {
      throw new Error("仅支持 mp4 / webm / mov / gif / webp / png / jpg 格式");
    }
    const ext = extMatch[0].toLowerCase();
    const response = await fetch(`/__recipe-media__/${encodeURIComponent(`${recipeId}${ext}`)}`, {
      method: "PUT",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file
    });
    if (!response.ok) {
      throw new Error("写入本机动图失败");
    }
    const entry = await response.json();
    setMediaMap((prev) => ({ ...prev, [recipeId]: entry }));
    return entry;
  }, []);

  return { mediaMap, uploadMedia };
}

function LoopVideoFrame({ src, playing, title, className = "recipe-media-fill" }) {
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
      className={className}
      src={src}
      autoPlay={playing}
      loop
      muted
      playsInline
      aria-label={`${title} 动图循环预览`}
    />
  );
}

function pickPrimaryAction(recipe) {
  const live = recipe.resources?.find((item) => item.kind === "live-demo");
  if (live) return { label: "打开官方在线体验", url: live.url, tone: "primary" };
  const skill = recipe.resources?.find((item) => item.kind === "skill");
  if (skill) return { label: "获取免费动效 Skill", url: skill.url, tone: "primary" };
  if (recipe.source?.url) return { label: "前往 X 查看原视频", url: recipe.source.url, tone: "subtle" };
  return null;
}

function pickFrameBadge(recipe, hasMedia, isVideo, hasStatic) {
  if (hasMedia) return { text: isVideo ? "动图循环" : "本机画面", tone: "live" };
  if (recipe.resources?.some((item) => item.kind === "live-demo")) {
    return { text: "有官方体验 & 免费源码", tone: "live" };
  }
  if (recipe.resources?.some((item) => item.kind === "skill")) {
    return { text: "有免费 AI 动效 Skill", tone: "accent" };
  }
  if (hasStatic) {
    return { text: recipeStatusLabels[recipe.status] ?? "已定稿", tone: "accent" };
  }
  return { text: "拖入动图/录屏即可播放", tone: "neutral" };
}

function RecipeTile({ recipe, localMedia, onUploadMedia, onOpenDetail, onOpenLightbox, onNotify }) {
  const LazyDemo = getLazyDemo(recipe);
  const agentPrompt = useMemo(() => buildRecipeAgentPrompt(recipe), [recipe]);
  const media = localMedia ?? (recipe.mediaUrl ? { url: recipe.mediaUrl, kind: recipe.mediaKind } : null);
  const [playing, setPlaying] = useState(true);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef(null);

  const isVideo = media?.kind === "video";
  const hasMedia = Boolean(media);
  const hasStatic = !hasMedia && !LazyDemo && Boolean(recipe.previewUrl);
  const badge = pickFrameBadge(recipe, hasMedia, isVideo, hasStatic);
  const primaryAction = pickPrimaryAction(recipe);

  const handleFile = async (file) => {
    if (!file || !import.meta.env.DEV) return;
    try {
      await onUploadMedia(recipe.id, file);
      setPlaying(true);
      onNotify?.(`已导入「${recipe.title}」本机动图`);
    } catch (error) {
      onNotify?.(error.message || "导入失败");
    }
  };

  return (
    <article className="recipe-tile" data-recipe-id={recipe.id} id={`recipe-${recipe.id}`}>
      <div
        className={`recipe-frame ${dragging ? "is-dragging" : ""}`}
        data-kind={hasMedia ? "media" : LazyDemo ? "demo" : hasStatic ? "static" : "editorial"}
        onDragOver={(event) => {
          if (!import.meta.env.DEV) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          if (!import.meta.env.DEV) return;
          event.preventDefault();
          setDragging(false);
          handleFile(event.dataTransfer.files?.[0]);
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPT_MEDIA}
          hidden
          onChange={(event) => {
            handleFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />

        <div className="recipe-frame__hud">
          <span className="recipe-frame__pill" data-tone={badge.tone}>
            {hasMedia ? (
              <FilmStrip size={13} weight="fill" aria-hidden="true" />
            ) : (
              <Sparkle size={13} weight="fill" aria-hidden="true" />
            )}
            <span>{badge.text}</span>
          </span>

          <div className="recipe-frame__tools">
            {recipe.palette?.length > 0 && !hasMedia && (
              <span className="recipe-palette" aria-hidden="true">
                {recipe.palette.map((color) => (
                  <i key={color} style={{ backgroundColor: color }} />
                ))}
              </span>
            )}

            {isVideo && (
              <button
                type="button"
                className="recipe-hud-icon"
                aria-label={playing ? `暂停 ${recipe.title} 动图` : `播放 ${recipe.title} 动图`}
                title={playing ? "暂停动图" : "播放动图"}
                onClick={() => setPlaying((value) => !value)}
              >
                {playing ? <Pause size={14} weight="fill" aria-hidden="true" /> : <Play size={14} weight="fill" aria-hidden="true" />}
              </button>
            )}

            {(hasMedia || hasStatic) && (
              <button
                type="button"
                className="recipe-hud-icon"
                aria-label={`放大查看 ${recipe.title}`}
                title="放大查看"
                onClick={() =>
                  onOpenLightbox({
                    recipe,
                    media: hasMedia ? media : { url: recipe.previewUrl, kind: "image" }
                  })
                }
              >
                <ArrowsOutSimple size={14} weight="bold" aria-hidden="true" />
              </button>
            )}

            {import.meta.env.DEV && !hasStatic && (
              <button
                type="button"
                className="recipe-hud-icon"
                aria-label={`导入或替换 ${recipe.title} 动图`}
                title="导入/替换本地动图 (.mp4/.webm/.mov/.gif/.png)"
                onClick={() => fileInputRef.current?.click()}
              >
                <UploadSimple size={14} weight="bold" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="recipe-frame__body">
          {hasMedia ? (
            <div
              className="recipe-media-stage"
              onDoubleClick={() => onOpenLightbox({ recipe, media })}
            >
              {isVideo ? (
                <LoopVideoFrame src={media.url} playing={playing} title={recipe.title} />
              ) : (
                <img className="recipe-media-fill" src={media.url} alt={`${recipe.title} 动图预览`} loading="lazy" />
              )}
            </div>
          ) : LazyDemo ? (
            <div className="recipe-frame__demo-slot">
              <LoadBoundary>
                <Suspense fallback={<div className="recipe-stage-loading" role="status">正在加载交互演示…</div>}>
                  <LazyDemo />
                </Suspense>
              </LoadBoundary>
            </div>
          ) : hasStatic ? (
            <div className="recipe-frame__static-slot">
              <img src={recipe.previewUrl} alt={`${recipe.title} 确认定稿`} loading="lazy" />
            </div>
          ) : (
            <div className="recipe-editorial">
              <div className="recipe-editorial__copy">
                {recipe.source.postExcerpt ? (
                  <p className="recipe-editorial__quote">“{recipe.source.postExcerpt}”</p>
                ) : null}
                <p className="recipe-editorial__summary">{recipe.summary}</p>
                <div className="recipe-editorial__tags">
                  {(recipe.tags ?? []).slice(0, 5).map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              </div>

              <div className="recipe-editorial__foot">
                {primaryAction ? (
                  <a
                    className={`recipe-editorial__cta recipe-editorial__cta--${primaryAction.tone}`}
                    href={primaryAction.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span>{primaryAction.label}</span>
                    <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
                  </a>
                ) : null}
                {import.meta.env.DEV ? (
                  <button
                    type="button"
                    className="recipe-upload-trigger"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <UploadSimple size={14} weight="bold" aria-hidden="true" />
                    <span>拖入或选择动图</span>
                  </button>
                ) : (
                  <span className="recipe-editorial__drop">
                    本机放 <code>{recipe.id}.mp4</code> 自动循环播放
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {dragging && (
          <div className="recipe-drop-overlay" aria-hidden="true">
            <UploadSimple size={28} weight="bold" />
            <span>松开即导入「{recipe.title}」动图框</span>
          </div>
        )}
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

function RecipeLightbox({ state, onClose, onOpenDetail, onNotify }) {
  const [playing, setPlaying] = useState(true);
  const agentPrompt = useMemo(() => (state ? buildRecipeAgentPrompt(state.recipe) : ""), [state]);

  useEffect(() => {
    setPlaying(true);
  }, [state]);

  useEffect(() => {
    if (!state) return undefined;
    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [state, onClose]);

  if (!state) return null;
  const { recipe, media } = state;
  const isVideo = media.kind === "video";

  return (
    <div className="recipe-lightbox" role="dialog" aria-modal="true" aria-label={`${recipe.title} 大图预览`}>
      <div className="recipe-lightbox__backdrop" onClick={onClose} aria-hidden="true" />
      <div className="recipe-lightbox__panel">
        <header className="recipe-lightbox__head">
          <div>
            <h2>{recipe.title}</h2>
            <span>
              {recipe.source.author}
              {recipe.source.handle ? ` (${recipe.source.handle})` : ""} · {recipe.source.platform}
            </span>
          </div>
          <div className="recipe-lightbox__actions">
            {isVideo && (
              <button
                type="button"
                className="public-button public-button--small"
                onClick={() => setPlaying((value) => !value)}
              >
                {playing ? <Pause size={14} weight="fill" aria-hidden="true" /> : <Play size={14} weight="fill" aria-hidden="true" />}
                <span>{playing ? "暂停" : "播放"}</span>
              </button>
            )}
            <button
              type="button"
              className="public-button public-button--small"
              onClick={() => {
                onClose();
                onOpenDetail(recipe.id);
              }}
            >
              查看拆解
            </button>
            <PublicCopyButton
              text={agentPrompt}
              label={`复制 ${recipe.title} AI 描述`}
              onCopy={() => onNotify?.(`已复制「${recipe.title}」的 AI 描述`)}
            />
            <button type="button" className="recipe-drawer__close" aria-label="关闭放大预览" onClick={onClose}>
              <X size={18} weight="bold" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="recipe-lightbox__stage">
          {isVideo ? (
            <LoopVideoFrame src={media.url} playing={playing} title={recipe.title} className="recipe-lightbox__media" />
          ) : (
            <img src={media.url} alt={`${recipe.title} 放大预览`} className="recipe-lightbox__media" />
          )}
        </div>
      </div>
    </div>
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

          {recipe.resources?.length > 0 && (
            <section className="recipe-resources" aria-label="官方资源与源码状态">
              <h3>
                <Code size={15} weight="bold" aria-hidden="true" />
                官方资源与源码状态
              </h3>
              <ul>
                {recipe.resources.map((res) => (
                  <li key={`${res.kind}-${res.label}`}>
                    <div>
                      <span className="recipe-resource-tag" data-kind={res.kind}>
                        {RESOURCE_KIND_LABELS[res.kind] ?? res.kind}
                      </span>
                      <strong>{res.label}</strong>
                      <small>{res.access}</small>
                    </div>
                    <a href={res.url} target="_blank" rel="noreferrer" className="public-button public-button--small">
                      前往 <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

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
            本机动图框用法：直接把录屏/动图拖进画廊卡片框（支持 macOS <code>Cmd+Shift+5</code> 录出的 <code>.mov</code>、<code>.mp4</code>、<code>.webm</code>、<code>.gif</code>），或放进{" "}
            <code>.local-cache/recipe-media/</code>，即在本机原汁原味无声循环播放（不会提交到公开仓库）。
          </p>
        </div>
      </aside>
    </div>
  );
}

export function RecipeGallery({ recipeId = null, onNotify }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [drawerRecipeId, setDrawerRecipeId] = useState(recipeId);
  const [lightboxState, setLightboxState] = useState(null);
  const { mediaMap: localMediaMap, uploadMedia } = useLocalRecipeMedia();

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
        description="统一 16:10 动图画框墙——直接在站内循环浏览原汁原味的动效，支持双击/全屏放大、拖拽导入新动图，一键复制四要素 AI 描述。"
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

      {visibleRecipes.length > 0 ? (
        <div className="recipes-wall">
          {visibleRecipes.map((recipe) => (
            <RecipeTile
              key={recipe.id}
              recipe={recipe}
              localMedia={localMediaMap[recipe.id] ?? null}
              onUploadMedia={uploadMedia}
              onOpenDetail={setDrawerRecipeId}
              onOpenLightbox={setLightboxState}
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
          本机动图支持直接拖拽到卡片框上导入，自动保存在 <code>.local-cache/recipe-media/</code>（仅本机循环预览，不推送至公开 Git 仓库）。
        </p>
        <a href="#/glossary">
          用表达词典拼装 UI 需求 <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </footer>

      <RecipeDetailDrawer recipe={activeDrawerRecipe} onClose={closeDrawer} onNotify={onNotify} />
      <RecipeLightbox
        state={lightboxState}
        onClose={() => setLightboxState(null)}
        onOpenDetail={setDrawerRecipeId}
        onNotify={onNotify}
      />
    </main>
  );
}

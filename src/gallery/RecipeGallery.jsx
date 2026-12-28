import { ChooseEffect } from "./DesignDraft.jsx";
import { useDirectory } from "./useDirectory.js";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowClockwise,
  ArrowLeft,
  ArrowsOutSimple,
  ArrowUpRight,
  BookOpenText,
  Check,
  Code,
  Copy,
  Eye,
  FilmStrip,
  MagnifyingGlass,
  Moon,
  Pause,
  Play,
  Sparkle,
  Sun,
  UploadSimple,
  WarningCircle,
  X
} from "@phosphor-icons/react";
import { recipes } from "../registry/recipes.js";
import { getTermById } from "../registry/glossary.js";
import {
  buildRecipeAgentPrompt,
  filterRecipes,
  recipeCategoryLabels
} from "./recipe-utils.js";
import {
  AFFECT_CATEGORY_LABELS,
  AffectCodeBlock,
  AffectComponentPreview,
  affectComponents,
  buildAffectReusePrompt,
  getAffectComponentById,
  loadAffectSource
} from "./affectui-catalog.jsx";
import {
  RecipeComponentPreview,
  buildRecipeComponentReusePrompt,
  getRecipeComponentMeta,
  loadRecipeComponentSource
} from "./recipe-components.jsx";
import { copyText } from "./copyText.js";
import { PublicCopyButton } from "./PublicCopyButton.jsx";
import { PublicPageHeading } from "./PublicPageHeading.jsx";
import { LoadBoundary } from "./LoadBoundary.jsx";
import "./public-pages.css";
import "./recipes.css";

const ACCEPT_MEDIA = ".mp4,.webm,.mov,.gif,.webp,.png,.jpg,.jpeg";

const RESOURCE_KIND_LABELS = {
  "live-demo": "官方在线体验",
  "source-code": "免费源码",
  skill: "免费 Skill",
  product: "关联产品"
};

function navigateHash(hash) {
  window.history.pushState(null, "", hash);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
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

function LoopVideo({ src, playing, title, className }) {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (playing) node.play?.().catch(() => {});
    else node.pause?.();
  }, [playing, src]);
  return (
    <video
      ref={ref}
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

function CircleCopyButton({ onCopyAction, label }) {
  const [copied, setCopied] = useState(false);

  const handleClick = async (event) => {
    event.stopPropagation();
    event.preventDefault();
    try {
      await onCopyAction();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // 忽略剪贴板权限拒绝
    }
  };

  return (
    <button
      type="button"
      className={`cl-icon-copy ${copied ? "is-copied" : ""}`}
      aria-label={label}
      title={copied ? "已复制" : label}
      onClick={handleClick}
    >
      {copied ? <Check size={15} weight="bold" aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
    </button>
  );
}

function getColumnCount(width) {
  if (width >= 1060) return 3;
  if (width >= 660) return 2;
  return 1;
}

function useWaterfallColumnCount() {
  const [cols, setCols] = useState(() =>
    typeof window === "undefined" ? 3 : getColumnCount(window.innerWidth)
  );

  useEffect(() => {
    const onResize = () => {
      const next = getColumnCount(window.innerWidth);
      setCols((prev) => (prev === next ? prev : next));
    };
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return cols;
}

function WaterfallViewport({ naturalWidth = 0, flush = false, children }) {
  const hostRef = useRef(null);
  const innerRef = useRef(null);
  const [box, setBox] = useState({ scale: 1, height: null });

  useLayoutEffect(() => {
    const host = hostRef.current;
    const inner = innerRef.current;
    if (!host || !inner || !naturalWidth) return undefined;

    const measure = () => {
      const avail = host.clientWidth;
      const rawH = inner.offsetHeight;
      if (!avail || !rawH) return;
      const nextScale = flush ? avail / naturalWidth : Math.min(1, avail / naturalWidth);
      const nextHeight = Math.max(48, Math.ceil(rawH * nextScale));
      setBox((prev) =>
        Math.abs(prev.scale - nextScale) < 0.003 && prev.height === nextHeight
          ? prev
          : { scale: nextScale, height: nextHeight }
      );
    };

    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [naturalWidth, flush]);

  if (!naturalWidth) {
    return (
      <div className="cl-wf-natural" inert>
        {children}
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      className="cl-wf-fit"
      style={box.height ? { height: `${box.height}px` } : undefined}
      inert
    >
      <div
        ref={innerRef}
        className="cl-wf-fit__inner"
        style={{
          width: `${naturalWidth}px`,
          "--wf-scale": box.scale
        }}
      >
        {children}
      </div>
    </div>
  );
}

function AffectCard({ item, styleVariant, canvasTheme, onNotify }) {
  const openDetail = () => navigateHash(`#/recipes/${item.id}`);

  const handleQuickCopy = async () => {
    const code = await loadAffectSource(item, styleVariant);
    await copyText(code);
    onNotify?.(`已复制「${item.title}」单文件源码`);
  };

  return (
    <article
      className="cl-card"
      data-component-id={item.id}
      data-kind="component"
    >
      <div
        className="cl-card__stage"
        data-theme={canvasTheme}
        data-flush={item.flush ? "true" : undefined}
        data-pad={item.stagePad}
        role="button"
        tabIndex={0}
        aria-label={`进入 ${item.title}（${item.zhTitle}）详情与源码`}
        onClick={openDetail}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openDetail();
          }
        }}
      >
        <WaterfallViewport naturalWidth={item.naturalWidth} flush={Boolean(item.flush)}>
          <LoadBoundary>
            <AffectComponentPreview item={item} variant={styleVariant} compact />
          </LoadBoundary>
        </WaterfallViewport>
      </div>

      <footer className="cl-card__foot">
        <button type="button" className="cl-card__meta" onClick={openDetail}>
          <h2>{item.title}</h2>
          <span>{item.zhTitle}</span>
        </button>
        <div className="cl-card__actions">
          <ChooseEffect item={item} variant={styleVariant} compact />
          <CircleCopyButton label={`复制 ${item.title} 单文件源码`} onCopyAction={handleQuickCopy} />
        </div>
      </footer>
    </article>
  );
}

function ReferenceCard({ recipe, localMedia, canvasTheme, onNotify }) {
  const openDetail = () => navigateHash(`#/recipes/${recipe.id}`);
  const compMeta = getRecipeComponentMeta(recipe.id);
  const media = localMedia ?? (recipe.mediaUrl ? { url: recipe.mediaUrl, kind: recipe.mediaKind } : null);
  const hasMedia = Boolean(media);
  const isVideo = media?.kind === "video";
  const hasComponent = Boolean(compMeta);
  const hasStatic = !hasMedia && !hasComponent && Boolean(recipe.previewUrl);
  const isFlush = hasMedia || Boolean(compMeta?.flush);

  const handleQuickCopy = async () => {
    if (compMeta) {
      const code = await loadRecipeComponentSource(recipe.id);
      await copyText(code);
      onNotify?.(`已复制「${recipe.title}」单文件源码`);
      return;
    }
    await copyText(buildRecipeAgentPrompt(recipe));
    onNotify?.(`已复制「${recipe.title}」的 AI 描述`);
  };

  const copyLabel = compMeta
    ? `复制 ${recipe.title} 单文件源码`
    : `复制 ${recipe.title} 的 AI 指令`;

  return (
    <article
      className="cl-card"
      data-recipe-id={recipe.id}
      data-kind={hasComponent ? "recipe-component" : "reference"}
      data-has-media={hasMedia ? "true" : undefined}
    >
      <div
        className="cl-card__stage cl-card__stage--ref"
        data-theme={hasComponent && !hasMedia ? canvasTheme : undefined}
        data-flush={isFlush ? "true" : undefined}
        role="button"
        tabIndex={0}
        aria-label={`进入 ${recipe.title} 交互预览与源码拆解`}
        onClick={openDetail}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openDetail();
          }
        }}
      >
        {hasMedia ? (
          isVideo ? (
            <LoopVideo src={media.url} playing title={recipe.title} className="cl-ref-media" />
          ) : (
            <img src={media.url} alt={`${recipe.title} 动图预览`} className="cl-ref-media" loading="lazy" />
          )
        ) : hasComponent ? (
          <WaterfallViewport naturalWidth={compMeta.naturalWidth} flush={Boolean(compMeta.flush)}>
            <LoadBoundary>
              <RecipeComponentPreview recipeId={recipe.id} compact />
            </LoadBoundary>
          </WaterfallViewport>
        ) : hasStatic ? (
          <div className="cl-ref-static-wrap">
            <img src={recipe.previewUrl} alt={`${recipe.title} 确认定稿`} className="cl-ref-static" loading="lazy" />
          </div>
        ) : (
          <div className="cl-ref-poster">
            {recipe.palette?.length > 0 && (
              <span className="cl-ref-dots" aria-hidden="true">
                {recipe.palette.map((hex) => (
                  <i key={hex} style={{ backgroundColor: hex }} />
                ))}
              </span>
            )}
            <p className="cl-ref-poster__quote">
              {recipe.source.postExcerpt ? `“${recipe.source.postExcerpt}”` : recipe.title}
            </p>
            <span className="cl-ref-poster__author">
              {recipe.source.author}
              {recipe.source.handle ? ` (${recipe.source.handle})` : ""}
            </span>
          </div>
        )}
      </div>

      <footer className="cl-card__foot">
        <button type="button" className="cl-card__meta" onClick={openDetail}>
          <h2>{recipe.title}</h2>
        </button>
        <div className="cl-card__actions">
          <ChooseEffect item={recipe} compact />
          <CircleCopyButton label={copyLabel} onCopyAction={handleQuickCopy} />
        </div>
      </footer>
    </article>
  );
}

function AffectComponentDetail({ item, initialStyle, initialTheme, onNotify }) {
  const [tab, setTab] = useState("preview");
  const [styleVariant, setStyleVariant] = useState(item.hasClean ? initialStyle : "classic");
  const [canvasTheme, setCanvasTheme] = useState(initialTheme);
  const [replayKey, setReplayKey] = useState(0);
  const [sourceCode, setSourceCode] = useState("");
  const [loadingCode, setLoadingCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const activePath = styleVariant === "clean" && item.cleanPath ? item.cleanPath : item.classicPath;
  const reusePrompt = useMemo(() => buildAffectReusePrompt(item, styleVariant), [item, styleVariant]);

  useEffect(() => {
    setStyleVariant(item.hasClean ? initialStyle : "classic");
    setTab("preview");
    setReplayKey(0);
    setCopiedCode(false);
    setCopiedPrompt(false);
  }, [item.id, item.hasClean, initialStyle]);

  useEffect(() => {
    let active = true;
    setLoadingCode(true);
    loadAffectSource(item, styleVariant).then((text) => {
      if (active) {
        setSourceCode(text);
        setLoadingCode(false);
      }
    });
    return () => {
      active = false;
    };
  }, [item, styleVariant]);

  const handleCopyPrompt = async () => {
    try {
      await copyText(reusePrompt);
      setCopiedPrompt(true);
      onNotify?.(`已复制「${item.title}」的 AI 复用指令`);
      window.setTimeout(() => setCopiedPrompt(false), 1600);
    } catch {
      onNotify?.("复制失败，请检查剪贴板权限");
    }
  };

  const handleCopyCode = async () => {
    try {
      const text = sourceCode || (await loadAffectSource(item, styleVariant));
      await copyText(text);
      setCopiedCode(true);
      onNotify?.(`已复制 ${activePath} 完整源码`);
      window.setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      onNotify?.("复制失败，请检查剪贴板权限");
    }
  };

  return (
    <main className="public-page public-container cl-detail-page">
      <nav className="cl-breadcrumb" aria-label="组件面包屑">
        <a href="#/recipes" className="cl-back-link">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>交互与视觉方案库</span>
        </a>
        <span>/</span>
        <span>{AFFECT_CATEGORY_LABELS[item.category] ?? item.category}</span>
        <span>/</span>
        <strong>{item.title}</strong>
      </nav>

      <header className="cl-detail-head">
        <div>
          <h1>
            {item.title} <small>{item.zhTitle}</small>
          </h1>
          <p>{item.summary}</p>
        </div>
        <div className="cl-detail-source-line">
          <span>单文件零依赖 React 组件 · MIT License</span>
          <code>libraries/affectui/{activePath}</code>
          <a href="https://github.com/flohoeller/affectui" target="_blank" rel="noreferrer">
            affectUI 上游仓库 <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
      </header>

      <div className="cl-detail-bar">
        <div className="cl-segmented" role="tablist" aria-label="切换预览与源码">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "preview"}
            onClick={() => setTab("preview")}
          >
            <Eye size={15} aria-hidden="true" />
            <span>预览</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "code"}
            onClick={() => setTab("code")}
          >
            <Code size={15} aria-hidden="true" />
            <span>源码</span>
          </button>
        </div>

        <div className="cl-detail-tools">
          <ChooseEffect item={item} variant={styleVariant} />
          {item.hasClean && (
            <div className="cl-mini-seg" role="group" aria-label="切换组件风格">
              <button
                type="button"
                aria-pressed={styleVariant === "classic"}
                onClick={() => setStyleVariant("classic")}
              >
                Classic
              </button>
              <button
                type="button"
                aria-pressed={styleVariant === "clean"}
                onClick={() => setStyleVariant("clean")}
              >
                Clean
              </button>
            </div>
          )}

          {tab === "preview" && (
            <>
              <div className="cl-mini-seg" role="group" aria-label="切换画布明暗主题">
                <button
                  type="button"
                  aria-label="浅色画布"
                  aria-pressed={canvasTheme === "light"}
                  onClick={() => setCanvasTheme("light")}
                >
                  <Sun size={14} weight="bold" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="深色画布"
                  aria-pressed={canvasTheme === "dark"}
                  onClick={() => setCanvasTheme("dark")}
                >
                  <Moon size={14} weight="bold" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                className="cl-tool-icon"
                aria-label="重播组件演示"
                title="重播演示"
                onClick={() => setReplayKey((k) => k + 1)}
              >
                <ArrowClockwise size={15} weight="bold" aria-hidden="true" />
              </button>
            </>
          )}

          <button
            type="button"
            className={`cl-secondary-copy ${copiedPrompt ? "is-copied" : ""}`}
            aria-label="复制 AI 复用指令"
            onClick={handleCopyPrompt}
          >
            {copiedPrompt ? <Check size={15} weight="bold" aria-hidden="true" /> : <Sparkle size={15} aria-hidden="true" />}
            <span>{copiedPrompt ? "已复制指令" : "AI 复用指令"}</span>
          </button>

          <button
            type="button"
            className={`cl-primary-copy ${copiedCode ? "is-copied" : ""}`}
            onClick={handleCopyCode}
          >
            {copiedCode ? <Check size={15} weight="bold" aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            <span>{copiedCode ? "已复制源码" : "复制源码"}</span>
          </button>
        </div>
      </div>

      {tab === "preview" ? (
        <section className="cl-detail-canvas" data-theme={canvasTheme} aria-label={`${item.title} 实时交互预览`}>
          <LoadBoundary key={`${item.id}-${styleVariant}-${replayKey}`}>
            <AffectComponentPreview key={`${item.id}-${styleVariant}-${replayKey}`} item={item} variant={styleVariant} />
          </LoadBoundary>
        </section>
      ) : (
        <section className="cl-detail-code" aria-label={`${item.title} 单文件源码`}>
          {loadingCode ? (
            <div className="cl-detail-loading" role="status">正在读取单文件源码…</div>
          ) : (
            <AffectCodeBlock code={sourceCode} language="tsx" filename={activePath} showLineNumbers maxHeight={640} />
          )}
        </section>
      )}

      <section className="cl-detail-usage">
        <div>
          <strong>如何直接用到你的项目</strong>
          <p>
            点右上角「复制源码」粘贴为任意 React 项目的单文件即可运行（样式与动效全内置，不依赖 Tailwind 或第三方动画库）；也可以点「AI 复用指令」把指向 <code>libraries/affectui/{activePath}</code> 的指令发给 AI，让它直接基于这份真代码接入你的业务数据。
          </p>
        </div>
      </section>
    </main>
  );
}

function ReferenceDetail({ recipe, initialTheme = "light", localMedia, onUploadMedia, onNotify }) {
  const compMeta = getRecipeComponentMeta(recipe.id);
  const [tab, setTab] = useState("preview");
  const [canvasTheme, setCanvasTheme] = useState(initialTheme);
  const [replayKey, setReplayKey] = useState(0);
  const [sourceCode, setSourceCode] = useState("");
  const [loadingCode, setLoadingCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const [playing, setPlaying] = useState(true);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef(null);

  const media = localMedia ?? (recipe.mediaUrl ? { url: recipe.mediaUrl, kind: recipe.mediaKind } : null);
  const hasMedia = Boolean(media);
  const isVideo = media?.kind === "video";
  const hasStatic = !hasMedia && Boolean(recipe.previewUrl);
  const agentPrompt = useMemo(() => buildRecipeAgentPrompt(recipe), [recipe]);
  const reusePrompt = useMemo(
    () => buildRecipeComponentReusePrompt(recipe, compMeta),
    [recipe, compMeta]
  );
  const linkedTerms = useMemo(
    () => (recipe.relatedTerms ?? []).map((termId) => getTermById(termId)).filter(Boolean),
    [recipe]
  );

  useEffect(() => {
    setTab("preview");
    setReplayKey(0);
    setCopiedCode(false);
    setCopiedPrompt(false);
  }, [recipe.id]);

  useEffect(() => {
    if (!compMeta) return undefined;
    let active = true;
    setLoadingCode(true);
    loadRecipeComponentSource(recipe.id).then((text) => {
      if (active) {
        setSourceCode(text);
        setLoadingCode(false);
      }
    });
    return () => {
      active = false;
    };
  }, [recipe.id, compMeta]);

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setLightboxOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [lightboxOpen]);

  const handleCopyPrompt = async () => {
    try {
      await copyText(reusePrompt);
      setCopiedPrompt(true);
      onNotify?.(`已复制「${recipe.title}」的 AI 复用指令`);
      window.setTimeout(() => setCopiedPrompt(false), 1600);
    } catch {
      onNotify?.("复制失败，请检查剪贴板权限");
    }
  };

  const handleCopyCode = async () => {
    if (!compMeta) return;
    try {
      const text = sourceCode || (await loadRecipeComponentSource(recipe.id));
      await copyText(text);
      setCopiedCode(true);
      onNotify?.(`已复制 ${compMeta.sourcePath} 完整源码`);
      window.setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      onNotify?.("复制失败，请检查剪贴板权限");
    }
  };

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
    <main className="public-page public-container cl-detail-page" data-recipe-id={recipe.id}>
      <nav className="cl-breadcrumb" aria-label="方案面包屑">
        <a href="#/recipes" className="cl-back-link">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>交互与视觉方案库</span>
        </a>
        <span>/</span>
        <span>{recipeCategoryLabels[recipe.category] ?? "灵感参考"}</span>
        <span>/</span>
        <strong>{recipe.title}</strong>
      </nav>

      <header className="cl-detail-head">
        <div>
          <h1>{recipe.title}</h1>
          <p>{recipe.summary}</p>
        </div>
        <div className="cl-detail-source-line">
          <ChooseEffect item={recipe} />
          {compMeta && (
            <>
              <span>单文件零依赖还原组件 · MIT License</span>
              <code>{compMeta.sourcePath}</code>
            </>
          )}
          <span>
            灵感来源：{recipe.source.author}
            {recipe.source.handle ? ` (${recipe.source.handle})` : ""} · {recipe.source.platform}
          </span>
          {recipe.source.url && (
            <a href={recipe.source.url} target="_blank" rel="noreferrer">
              查看原帖 <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          )}
        </div>
      </header>

      {compMeta && (
        <section className="cl-recipe-live-section" aria-label="单文件组件实时预览与源码">
          <div className="cl-detail-bar">
            <div className="cl-segmented" role="tablist" aria-label="切换预览与源码">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "preview"}
                onClick={() => setTab("preview")}
              >
                <Eye size={15} aria-hidden="true" />
                <span>预览</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "code"}
                onClick={() => setTab("code")}
              >
                <Code size={15} aria-hidden="true" />
                <span>源码</span>
              </button>
            </div>

            <div className="cl-detail-tools">
              <ChooseEffect item={recipe} />
              {tab === "preview" && (
                <>
                  <div className="cl-mini-seg" role="group" aria-label="切换画布明暗主题">
                    <button
                      type="button"
                      aria-label="浅色画布"
                      aria-pressed={canvasTheme === "light"}
                      onClick={() => setCanvasTheme("light")}
                    >
                      <Sun size={14} weight="bold" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="深色画布"
                      aria-pressed={canvasTheme === "dark"}
                      onClick={() => setCanvasTheme("dark")}
                    >
                      <Moon size={14} weight="bold" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    className="cl-tool-icon"
                    aria-label="重播组件演示"
                    title="重播演示"
                    onClick={() => setReplayKey((k) => k + 1)}
                  >
                    <ArrowClockwise size={15} weight="bold" aria-hidden="true" />
                  </button>
                </>
              )}

              <button
                type="button"
                className={`cl-secondary-copy ${copiedPrompt ? "is-copied" : ""}`}
                aria-label="复制 AI 复用指令"
                onClick={handleCopyPrompt}
              >
                {copiedPrompt ? <Check size={15} weight="bold" aria-hidden="true" /> : <Sparkle size={15} aria-hidden="true" />}
                <span>{copiedPrompt ? "已复制指令" : "AI 复用指令"}</span>
              </button>

              <button
                type="button"
                className={`cl-primary-copy ${copiedCode ? "is-copied" : ""}`}
                onClick={handleCopyCode}
              >
                {copiedCode ? <Check size={15} weight="bold" aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                <span>{copiedCode ? "已复制源码" : "复制源码"}</span>
              </button>
            </div>
          </div>

          {tab === "preview" ? (
            <div className="cl-detail-canvas" data-theme={canvasTheme} aria-label={`${recipe.title} 1:1 实时交互预览`}>
              <LoadBoundary key={`${recipe.id}-${replayKey}`}>
                <RecipeComponentPreview key={`${recipe.id}-${replayKey}`} recipeId={recipe.id} />
              </LoadBoundary>
            </div>
          ) : (
            <div className="cl-detail-code" aria-label={`${recipe.title} 单文件源码`}>
              {loadingCode ? (
                <div className="cl-detail-loading" role="status">正在读取单文件源码…</div>
              ) : (
                <AffectCodeBlock
                  code={sourceCode}
                  language="tsx"
                  filename={compMeta.fileName}
                  showLineNumbers
                  maxHeight={640}
                />
              )}
            </div>
          )}
        </section>
      )}

      {compMeta && (
        <h2 className="cl-ref-subhead">原帖设计拆解与本机录屏对照</h2>
      )}

      <div className="cl-ref-detail-grid">
        <div
          className={`cl-ref-stage ${dragging ? "is-dragging" : ""}`}
          data-kind={hasMedia ? "media" : hasStatic ? "static" : "empty"}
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

          {hasMedia ? (
            <>
              {isVideo ? (
                <LoopVideo src={media.url} playing={playing} title={recipe.title} className="cl-ref-media" />
              ) : (
                <img src={media.url} alt={`${recipe.title} 动图预览`} className="cl-ref-media" />
              )}
              <div className="cl-ref-stage__tools">
                {isVideo && (
                  <button
                    type="button"
                    className="cl-tool-icon"
                    aria-label={playing ? "暂停动图" : "播放动图"}
                    onClick={() => setPlaying((v) => !v)}
                  >
                    {playing ? <Pause size={14} weight="fill" aria-hidden="true" /> : <Play size={14} weight="fill" aria-hidden="true" />}
                  </button>
                )}
                <button
                  type="button"
                  className="cl-tool-icon"
                  aria-label={`放大查看 ${recipe.title}`}
                  onClick={() => setLightboxOpen(true)}
                >
                  <ArrowsOutSimple size={14} weight="bold" aria-hidden="true" />
                </button>
                {import.meta.env.DEV && (
                  <button
                    type="button"
                    className="cl-tool-icon"
                    aria-label={`替换 ${recipe.title} 动图`}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <UploadSimple size={14} weight="bold" aria-hidden="true" />
                  </button>
                )}
              </div>
            </>
          ) : hasStatic ? (
            <img src={recipe.previewUrl} alt={`${recipe.title} 确认定稿`} className="cl-ref-static" />
          ) : (
            <div className="cl-ref-empty-stage">
              <FilmStrip size={28} aria-hidden="true" />
              {recipe.source.postExcerpt && <blockquote>“{recipe.source.postExcerpt}”</blockquote>}
              <p>可把录屏（macOS .mov / .mp4 / .webm / .gif）直接拖到这里循环预览，不提交公开仓库。</p>
              <div className="cl-demo-row">
                {import.meta.env.DEV && (
                  <button type="button" className="cl-primary-copy" onClick={() => fileInputRef.current?.click()}>
                    <UploadSimple size={15} weight="bold" aria-hidden="true" />
                    <span>拖入或选择动图</span>
                  </button>
                )}
                {recipe.resources?.[0] && (
                  <a href={recipe.resources[0].url} target="_blank" rel="noreferrer" className="public-button public-button--small">
                    {recipe.resources[0].label} <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="cl-ref-info">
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

          <dl className="recipe-anatomy">
            <div><dt>载体形态</dt><dd>{recipe.anatomy.carrier}</dd></div>
            <div><dt>表面材质</dt><dd>{recipe.anatomy.surface}</dd></div>
            <div><dt>触发与状态</dt><dd>{recipe.anatomy.trigger}</dd></div>
            <div><dt>动效手法</dt><dd>{recipe.anatomy.motion}</dd></div>
          </dl>

          {recipe.avoid?.length > 0 && (
            <div className="recipe-avoid">
              <span><WarningCircle size={15} weight="bold" aria-hidden="true" />不要这样做</span>
              <ul>{recipe.avoid.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
          )}

          {recipe.rejectedPreviews?.length > 0 && (
            <div className="recipe-rejected">
              <strong>反例对照</strong>
              <div className="recipe-rejected__grid">
                {recipe.rejectedPreviews.map((item) => (
                  <figure key={item.path} className="recipe-rejected__item">
                    {item.url ? <img src={item.url} alt={item.label} loading="lazy" /> : null}
                    <figcaption><strong>{item.label}</strong><span>{item.reason}</span></figcaption>
                  </figure>
                ))}
              </div>
            </div>
          )}

          {linkedTerms.length > 0 && (
            <div className="recipe-terms">
              <span className="recipe-terms__label"><BookOpenText size={15} aria-hidden="true" />涉及高频词：</span>
              <div className="recipe-terms__chips">
                {linkedTerms.map((term) => (
                  <a key={term.id} href={`#/glossary/${term.id}`} className="recipe-term-chip">{term.term}</a>
                ))}
              </div>
            </div>
          )}

          <div className="recipe-prompt-box">
            <div className="recipe-prompt-box__head">
              <div>
                <strong>发给 AI 复刻这段效果</strong>
                <small>四要素拆解 + 避坑约束 + 出处标注</small>
              </div>
              <PublicCopyButton
                text={agentPrompt}
                label={`复制 ${recipe.title} 的完整指令`}
                onCopy={() => onNotify?.(`已复制「${recipe.title}」的 AI 描述`)}
              />
            </div>
            <pre className="recipe-prompt-box__code">{agentPrompt}</pre>
          </div>
        </div>
      </div>

      {lightboxOpen && hasMedia && (
        <div className="recipe-lightbox" role="dialog" aria-modal="true" aria-label={`${recipe.title} 大图预览`}>
          <div className="recipe-lightbox__backdrop" onClick={() => setLightboxOpen(false)} aria-hidden="true" />
          <div className="recipe-lightbox__panel">
            <header className="recipe-lightbox__head">
              <h2>{recipe.title}</h2>
              <button type="button" className="cl-tool-icon" aria-label="关闭放大预览" onClick={() => setLightboxOpen(false)}>
                <X size={18} weight="bold" aria-hidden="true" />
              </button>
            </header>
            <div className="recipe-lightbox__stage">
              {isVideo ? (
                <LoopVideo src={media.url} playing={playing} title={recipe.title} className="recipe-lightbox__media" />
              ) : (
                <img src={media.url} alt={`${recipe.title} 放大预览`} className="recipe-lightbox__media" />
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export function RecipeGallery({ recipeId = null, onNotify }) {
  const [{query, section, styleVariant, canvasTheme}, change] = useDirectory("recipes",
    {query: "", section: "all", styleVariant: "classic", canvasTheme: "light"}, !recipeId);
  const setQuery = query => change({query});
  const setSection = section => change({section});
  const setStyleVariant = styleVariant => change({styleVariant});
  const setCanvasTheme = canvasTheme => change({canvasTheme});
  const { mediaMap, uploadMedia } = useLocalRecipeMedia();
  const colCount = useWaterfallColumnCount();

  const detailAffect = useMemo(() => (recipeId ? getAffectComponentById(recipeId) : null), [recipeId]);
  const detailRecipe = useMemo(() => (recipeId ? recipes.find((item) => item.id === recipeId) ?? null : null), [recipeId]);

  const normalized = query.trim().toLowerCase();

  const visibleAffect = useMemo(() => {
    if (section === "references") return [];
    return affectComponents.filter((item) => {
      if (section !== "all" && item.category !== section) return false;
      if (!normalized) return true;
      return [item.id, item.title, item.zhTitle, item.summary, ...(item.tags ?? [])]
        .join(" ")
        .toLowerCase()
        .includes(normalized);
    });
  }, [section, normalized]);

  const visibleReferences = useMemo(() => {
    if (section !== "all" && section !== "references") return [];
    return filterRecipes(recipes, { query, category: "all" });
  }, [section, query]);

  // 按高低自然错落的节奏编排瀑布流，避免同高卡片扎堆成水平排
  const orderedFeed = useMemo(() => {
    const toRecipeEntry = (recipe) => {
      const meta = getRecipeComponentMeta(recipe.id);
      return {
        type: "recipe",
        key: recipe.id,
        recipe,
        weight: meta?.waterfallWeight ?? 0.52
      };
    };
    const toAffectEntry = (item) => ({
      type: "affect",
      key: item.id,
      item,
      weight: item.waterfallWeight ?? 0.6
    });

    if (section === "all" && !normalized) {
      const byKey = new Map([
        ...visibleReferences.map((r) => [r.id, toRecipeEntry(r)]),
        ...visibleAffect.map((i) => [i.id, toAffectEntry(i)])
      ]);
      const curatedIds = [
        "apple-bento-widgets",
        "spiral-subscription-calendar",
        "affect-thinking-loader",
        "travel-language-switcher",
        "spring-micro-interactions",
        "affect-segmented-control",
        "affect-color-picker",
        "affect-tool-call-card",
        "affect-model-orbit",
        "affect-number-ticker",
        "affect-decision-inbox",
        "affect-cover-flow",
        "affect-otp-input",
        "affect-smart-recommendation",
        "affect-enrichment-orbit",
        "affect-button",
        "affect-layer-stack",
        "affect-change-summary",
        "affect-reaction-bar",
        "affect-progress-tracker",
        "affect-model-wheel",
        "affect-switch",
        "affect-integration-beam",
        "affect-notification-stack",
        "affect-rating",
        "affect-ghosted-chat",
        "affect-code-block",
        "affect-shimmer-loader",
        "affect-grid-background",
        "affect-tag-input",
        "affect-text-reveal",
        "affect-date-picker",
        "rounded-brush-wordmark"
      ];
      const placed = [];
      const seen = new Set();
      for (const id of curatedIds) {
        const found = byKey.get(id);
        if (found) {
          placed.push(found);
          seen.add(id);
        }
      }
      for (const [id, entry] of byKey.entries()) {
        if (!seen.has(id)) placed.push(entry);
      }
      return placed;
    }

    return [
      ...visibleAffect.map(toAffectEntry),
      ...visibleReferences.map(toRecipeEntry)
    ];
  }, [section, normalized, visibleAffect, visibleReferences]);

  const waterfallColumns = useMemo(() => {
    const count = Math.max(1, colCount);
    const cols = Array.from({ length: count }, () => []);
    const heights = Array.from({ length: count }, () => 0);
    for (const entry of orderedFeed) {
      let target = 0;
      for (let i = 1; i < count; i += 1) {
        if (heights[i] < heights[target] - 0.02) {
          target = i;
        }
      }
      cols[target].push(entry);
      heights[target] += entry.weight + 0.1;
    }
    return cols;
  }, [orderedFeed, colCount]);

  if (detailAffect) {
    return (
      <AffectComponentDetail
        item={detailAffect}
        initialStyle={new URLSearchParams(window.location.hash.split("?")[1]).get("style") === "clean" ? "clean" : styleVariant}
        initialTheme={canvasTheme}
        onNotify={onNotify}
      />
    );
  }

  if (detailRecipe) {
    return (
      <ReferenceDetail
        recipe={detailRecipe}
        initialTheme={canvasTheme}
        localMedia={mediaMap[detailRecipe.id] ?? null}
        onUploadMedia={uploadMedia}
        onNotify={onNotify}
      />
    );
  }

  const totalCount = affectComponents.length + recipes.length;
  const visibleTotal = visibleAffect.length + visibleReferences.length;

  const tabs = [
    { id: "all", label: "全部", count: totalCount },
    { id: "agent", label: "AI Agent", count: affectComponents.filter((i) => i.category === "agent").length },
    { id: "illustrations", label: "动态插画", count: affectComponents.filter((i) => i.category === "illustrations").length },
    { id: "motion", label: "动效原语", count: affectComponents.filter((i) => i.category === "motion").length },
    { id: "controls", label: "交互控件", count: affectComponents.filter((i) => i.category === "controls").length },
    { id: "references", label: "灵感与录屏", count: recipes.length }
  ];

  return (
    <main className="public-page public-container cl-page">
      <PublicPageHeading
        id="recipes-title"
        title="交互与视觉方案库"
        description="收录 32 个零依赖单文件 React 组件与原生比例交互灵感，按真实高度无框错落排布；点任意画布进入 1:1 实时交互沙盒与完整源码。"
      />

      <div className="cl-toolbar">
        <div className="lab-filters" role="group" aria-label="按分类筛选组件与方案">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className="lab-filter"
              aria-pressed={section === tab.id}
              onClick={() => setSection(tab.id)}
            >
              <span>{tab.label}</span>
              <small>{tab.count}</small>
            </button>
          ))}
        </div>

        <div className="cl-toolbar__right">
          <div className="cl-mini-seg" role="group" aria-label="切换默认组件风格">
            <button type="button" aria-pressed={styleVariant === "classic"} onClick={() => setStyleVariant("classic")}>
              Classic
            </button>
            <button type="button" aria-pressed={styleVariant === "clean"} onClick={() => setStyleVariant("clean")}>
              Clean
            </button>
          </div>

          <div className="cl-mini-seg" role="group" aria-label="切换画廊预览明暗主题">
            <button
              type="button"
              aria-label="浅色预览"
              aria-pressed={canvasTheme === "light"}
              onClick={() => setCanvasTheme("light")}
            >
              <Sun size={14} weight="bold" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="深色预览"
              aria-pressed={canvasTheme === "dark"}
              onClick={() => setCanvasTheme("dark")}
            >
              <Moon size={14} weight="bold" aria-hidden="true" />
            </button>
          </div>

          <label className="catalog-search cl-search">
            <MagnifyingGlass size={18} aria-hidden="true" />
            <input
              aria-label="搜索组件或交互方案"
              placeholder="搜索组件、动效或灵感…"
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

      {visibleTotal > 0 ? (
        <div className="cl-grid cl-waterfall" data-cols={waterfallColumns.length}>
          {waterfallColumns.map((colEntries, colIdx) => (
            <div key={colIdx} className="cl-waterfall__col">
              {colEntries.map((entry) =>
                entry.type === "affect" ? (
                  <AffectCard
                    key={entry.key}
                    item={entry.item}
                    styleVariant={styleVariant}
                    canvasTheme={canvasTheme}
                    onNotify={onNotify}
                  />
                ) : (
                  <ReferenceCard
                    key={entry.key}
                    recipe={entry.recipe}
                    localMedia={mediaMap[entry.recipe.id] ?? null}
                    canvasTheme={canvasTheme}
                    onNotify={onNotify}
                  />
                )
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="catalog-empty">
          <h2>没有找到匹配的组件或方案</h2>
          <p>试试搜索“Tool”“Orbit”“OTP”“线圈”“模糊”或切换分类。</p>
          <button
            type="button"
            onClick={() => {
              change({query: "", section: "all"});
            }}
          >
            重置筛选
          </button>
        </div>
      )}

      <footer className="catalog-footer">
        <p>
          开源组件源自 <a href="https://github.com/flohoeller/affectui" target="_blank" rel="noreferrer">affectUI</a>（MIT License，源码存于 <code>libraries/affectui/</code>）；点任意卡片进入 1:1 交互预览与单文件源码页。
        </p>
        <a href="#/glossary">
          去表达词典拼装 UI 需求 <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </footer>
    </main>
  );
}

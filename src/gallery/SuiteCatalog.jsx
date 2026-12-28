import { kits } from "./kits.js";
import { ChooseSuite } from "./DesignDraft.jsx";
import { useDesignDraft } from "./draft-context.js";
import { buildAgentInstruction } from "./agent-instructions.js";
import { copyText } from "./copyText.js";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Circle,
  CircleHalf,
  Copy,
  MagnifyingGlass,
  Moon,
  Plus,
  SlidersHorizontal,
  Stack,
  Sun,
  X
} from "@phosphor-icons/react";
import { useDirectory } from "./useDirectory.js";
import { useEffect, useMemo, useState } from "react";
import { recordEvent } from "./telemetry.js";
import { SuiteCover } from "./SuiteCover.jsx";
import { LoadBoundary } from "./LoadBoundary.jsx";
import { filterSuites, suiteStatusLabels } from "./catalog-data.js";

const showcaseCache = new Map();

function prefetchShowcase(suite) {
  if (!suite?.loadShowcase || showcaseCache.has(suite.id)) return;
  const promise = suite.loadShowcase().catch(() => null);
  showcaseCache.set(suite.id, promise);
}

function LiveThemeStage({ suites, onOpenSuite, onNotify }) {
  const { draft, update, show } = useDesignDraft();
  const [stageSuiteId, setStageSuiteId] = useState(() => draft.suiteId ?? suites[0]?.id ?? "quiet-workspace");
  const [stageDensity, setStageDensity] = useState("comfortable");
  const [stageKitId, setStageKitId] = useState("");
  const [showcaseMod, setShowcaseMod] = useState(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const stageSuite = useMemo(
    () => suites.find((s) => s.id === stageSuiteId) ?? suites[0],
    [suites, stageSuiteId]
  );

  const suiteKits = useMemo(
    () => kits.filter((k) => k.preferred === stageSuite?.id),
    [stageSuite]
  );

  const activeKit = useMemo(
    () => suiteKits.find((k) => k.id === stageKitId) ?? suiteKits[0] ?? null,
    [suiteKits, stageKitId]
  );

  useEffect(() => {
    if (suiteKits.length > 0 && !suiteKits.some((k) => k.id === stageKitId)) {
      setStageKitId(suiteKits[0].id);
    }
    if (stageSuite && !stageSuite.densities.includes(stageDensity)) {
      setStageDensity(stageSuite.densities[0] ?? "comfortable");
    }
  }, [stageSuite, suiteKits, stageKitId, stageDensity]);

  useEffect(() => {
    if (!stageSuite?.loadShowcase) {
      setShowcaseMod(null);
      return undefined;
    }
    let active = true;
    const cached = showcaseCache.get(stageSuite.id) ?? stageSuite.loadShowcase();
    showcaseCache.set(stageSuite.id, cached);
    cached
      .then((loaded) => {
        if (active) setShowcaseMod(loaded);
      })
      .catch(() => {
        if (active) setShowcaseMod(null);
      });
    return () => {
      active = false;
    };
  }, [stageSuite]);

  if (!stageSuite) return null;

  const isDarkFirst = stageSuite.modes[0] === "dark" && !stageSuite.modes.includes("light");
  const isDraftSuite = stageSuite.status === "draft";
  const isChosenBase = draft.suiteId === stageSuite.id;
  const LiveScene = activeKit && showcaseMod?.scenes?.[activeKit.id] ? showcaseMod.scenes[activeKit.id] : null;
  const FallbackOverview = !LiveScene && showcaseMod?.pages?.playground ? showcaseMod.pages.playground : null;

  const handleSetBase = () => {
    if (isDraftSuite) return;
    if (isChosenBase) {
      show();
      return;
    }
    update({
      suiteId: stageSuite.id,
      kitId: activeKit?.preferred === stageSuite.id ? activeKit.id : null
    });
    onNotify?.(`已将「${stageSuite.localizedName}」设为当前设计配方基底`);
  };

  const handleCopySuitePrompt = async () => {
    if (isDraftSuite) return;
    try {
      const text = buildAgentInstruction({ suite: stageSuite, kit: activeKit });
      await copyText(text);
      setCopiedPrompt(true);
      onNotify?.(`已复制「${stageSuite.localizedName}」AI 接入指令`);
      window.setTimeout(() => setCopiedPrompt(false), 1600);
    } catch {
      onNotify?.("复制受限，请进入接入指南手动复制");
    }
  };

  return (
    <section className="live-stage" aria-label="实时换肤体验舞台">
      <div className="live-stage__pills" role="tablist" aria-label="切换实时体验套系">
        {suites.map((suite) => {
          const active = suite.id === stageSuite.id;
          const swatch = suite.swatches?.[1] ?? suite.swatches?.[0] ?? "#475569";
          const darkOnly = suite.modes[0] === "dark" && !suite.modes.includes("light");
          return (
            <button
              key={suite.id}
              type="button"
              role="tab"
              aria-selected={active}
              className="live-stage__pill"
              onPointerEnter={() => prefetchShowcase(suite)}
              onFocus={() => prefetchShowcase(suite)}
              onClick={() => {
                setStageSuiteId(suite.id);
                setCopiedPrompt(false);
              }}
            >
              <i className="live-stage__swatch" style={{ backgroundColor: swatch }} aria-hidden="true" />
              <span>{suite.localizedName}</span>
              {darkOnly && <Moon size={12} weight="fill" aria-hidden="true" className="live-stage__moon" />}
            </button>
          );
        })}
      </div>

      <div className="live-stage__frame" data-dark={isDarkFirst ? "true" : "false"}>
        <header className="live-stage__chrome">
          <div className="live-stage__titleGroup">
            <span className="live-stage__traffic" aria-hidden="true">
              <i /><i /><i />
            </span>
            <div className="live-stage__identity">
              <strong>{stageSuite.displayName} · {stageSuite.localizedName}</strong>
              <span>{activeKit ? activeKit.title : stageSuite.styleLabel}</span>
            </div>

            {suiteKits.length > 1 && (
              <div className="live-stage__miniSeg" role="group" aria-label="切换当前套系演示场景">
                {suiteKits.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    aria-pressed={activeKit?.id === k.id}
                    onClick={() => setStageKitId(k.id)}
                  >
                    {k.title.replace(/工作台$/, "")}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="live-stage__tools">
            {stageSuite.densities.length > 1 && (
              <div className="live-stage__miniSeg" role="group" aria-label="切换舞台密度">
                {stageSuite.densities.map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={stageDensity === d}
                    onClick={() => setStageDensity(d)}
                  >
                    {d === "comfortable" ? "舒适" : "紧凑"}
                  </button>
                ))}
              </div>
            )}

            <a href="#/compare" className="live-stage__ghostLink">
              <SlidersHorizontal size={14} aria-hidden="true" />
              <span>同场景 A/B 对比</span>
            </a>

            {!isDraftSuite && (
              <a href={`#/usage?suite=${stageSuite.id}`} className="live-stage__ghostLink">
                <span>接入与下载</span>
              </a>
            )}

            <button
              type="button"
              className="live-stage__ghostBtn"
              onClick={() => onOpenSuite(stageSuite.id, "components")}
            >
              <span>七态组件 ({stageSuite.capabilities.components.length})</span>
              <ArrowRight size={13} aria-hidden="true" />
            </button>

            {!isDraftSuite && (
              <>
                <button
                  type="button"
                  className={`live-stage__baseBtn ${isChosenBase ? "is-active" : ""}`}
                  onClick={handleSetBase}
                >
                  {isChosenBase ? <Check size={14} weight="bold" aria-hidden="true" /> : <Plus size={14} weight="bold" aria-hidden="true" />}
                  <span>{isChosenBase ? "已设基底" : "设为配方基底"}</span>
                </button>

                <button
                  type="button"
                  className={`live-stage__copyBtn ${copiedPrompt ? "is-copied" : ""}`}
                  onClick={handleCopySuitePrompt}
                >
                  {copiedPrompt ? <Check size={14} weight="bold" aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  <span>{copiedPrompt ? "已复制指令" : "复制 AI 接入指令"}</span>
                </button>
              </>
            )}
          </div>
        </header>

        <div
          className="live-stage__viewport"
          data-ui-system={stageSuite.id}
          data-density={stageDensity}
        >
          {LiveScene ? (
            <LoadBoundary key={`${stageSuite.id}-${activeKit.id}-${stageDensity}`}>
              <LiveScene />
            </LoadBoundary>
          ) : FallbackOverview ? (
            <LoadBoundary key={`${stageSuite.id}-overview`}>
              <FallbackOverview suite={stageSuite} density={stageDensity} onNotify={onNotify} />
            </LoadBoundary>
          ) : (
            <div className="live-stage__coverFallback">
              <SuiteCover suite={stageSuite} presentation="components" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function SuiteCard({ suite, onOpenSuite }) {
  const preview = suite.selection?.scenePreview;
  const examples = kits.filter((kit) => kit.preferred === suite.id);
  const ModeIcon = suite.modes.length > 1 ? CircleHalf : suite.modes[0] === "dark" ? Moon : Sun;
  return (
    <article className="catalog-card" data-suite-id={suite.id}>
      <div className="catalog-card__preview">
        <SuiteCover suite={suite} presentation="scene" />
        {preview && <span className="catalog-concept">概念图 · {preview.title}</span>}
        <button
          className="catalog-card__preview-link"
          type="button"
          onClick={() => onOpenSuite(suite.id, "components")}
          aria-label={`预览 ${suite.displayName} 套系`}
        >
          <span className="catalog-card__preview-action">
            查看组件目录 <ArrowRight size={15} aria-hidden="true" />
          </span>
        </button>
      </div>
      <div className="catalog-card__body">
        <div className="catalog-card__heading">
          <h2>
            <span className="catalog-card__name">{suite.displayName}</span>{" "}
            <span className="catalog-card__localized">
              <span aria-hidden="true">/</span> {suite.localizedName}
            </span>
          </h2>
          <ChooseSuite suite={suite} />
        </div>
        <p>{suite.selection?.summary ?? suite.description}</p>
        <div className="catalog-card__meta">
          <span data-status={suite.status}>
            <Circle className="catalog-card__status-icon" size={12} weight="fill" aria-hidden="true" />
            {suiteStatusLabels[suite.status]}
          </span>
          <span>
            <Stack size={18} aria-hidden="true" />
            {suite.capabilities.components.length} 类组件
          </span>
          <span
            className="catalog-card__mode"
            data-mode={suite.modes.length > 1 ? "mixed" : suite.modes[0]}
          >
            <ModeIcon size={16} weight="duotone" aria-hidden="true" />
            {suite.modes.map((mode) => (mode === "light" ? "浅色" : "深色")).join(" / ")}
          </span>
          <span className="catalog-card__version">v{suite.version}</span>
        </div>
        <div className="catalog-actions">
          {examples.length > 0 && (
            <a
              href={examples.length === 1 ? `#/scenes/${examples[0].id}` : `#/systems/${suite.id}/patterns`}
              title={examples.map((example) => example.title).join("、")}
            >
              体验示例{examples.length > 1 && ` (${examples.length})`}
            </a>
          )}
          <button
            type="button"
            onClick={() => onOpenSuite(suite.id, "components")}
            aria-label={`进入 ${suite.displayName}`}
          >
            查看组件
          </button>
          {suite.status !== "draft" && (
            <a href={`#/usage?suite=${suite.id}`}>
              用于我的项目
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function SuiteCatalog({ suites, onOpenSuite, onNotify }) {
  useEffect(() => recordEvent("catalog_view"), []);
  const [{ query, mode }, change] = useDirectory("systems", { query: "", mode: "all" });
  const setQuery = (nextQuery) => change({ query: nextQuery });
  const matches = useMemo(() => filterSuites(suites, query), [suites, query]);
  const filteredSuites = matches.filter((item) => mode === "all" || item.modes.includes(mode));
  const single = filteredSuites.length === 1 ? filteredSuites[0] : null;

  return (
    <main className="catalog-page public-container">
      <header className="studio-hero">
        <h1 id="suite-directory-title">探索设计体系</h1>
        <p>点选套系胶囊 0 秒原地切换真实工作台皮肤，满意即可设为配方基底或一键复制 AI 接入指令。</p>
      </header>

      <LiveThemeStage suites={suites} onOpenSuite={onOpenSuite} onNotify={onNotify} />

      <section id="suite-directory" className="catalog-directory-section" aria-labelledby="suite-directory-title">
        <div className="catalog-toolbar">
          <div className="catalog-toolbar__left">
            <h2 className="catalog-subhead">全部独立套系名片</h2>
            <div className="lab-filters" role="group" aria-label="按外观筛选">
              {[
                ["all", "全部"],
                ["light", "浅色"],
                ["dark", "深色"]
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className="lab-filter"
                  aria-pressed={mode === key}
                  onClick={() => change({ mode: key })}
                >
                  {label}
                  <small>{matches.filter((item) => key === "all" || item.modes.includes(key)).length}</small>
                </button>
              ))}
            </div>
          </div>

          <label className="catalog-search">
            <MagnifyingGlass size={20} aria-hidden="true" />
            <input
              aria-label="搜索全部套系"
              placeholder="搜索设计体系或场景关键词…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="清除搜索">
                <X size={17} aria-hidden="true" />
              </button>
            )}
          </label>
        </div>

        <div className="catalog-grid">
          {filteredSuites.map((suite) => (
            <SuiteCard key={suite.id} suite={suite} onOpenSuite={onOpenSuite} />
          ))}
        </div>

        {filteredSuites.length === 0 && (
          <div className="catalog-empty">
            <h2>没有找到匹配的设计系统</h2>
            <p>试试其他名称或场景关键词。</p>
            <button type="button" onClick={() => change({ query: "", mode: "all" })}>
              重置筛选
            </button>
          </div>
        )}

        <p className="catalog-result" role="status">
          {query || mode !== "all" ? `找到 ${filteredSuites.length} 套设计系统` : `共 ${suites.length} 套独立设计系统`}
        </p>
      </section>

      <footer className="catalog-footer">
        <p>每套设计系统均拥有独立 Token 前缀、CSS 作用域与七态组件契约，彼此零样式污染。</p>
        {single?.status !== "draft" && filteredSuites.length > 0 && (
          <a href={single ? `#/usage?suite=${single.id}` : "#/usage"}>
            {single ? `使用${single.localizedName}` : "选择套系开始设计"} <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        )}
      </footer>
    </main>
  );
}

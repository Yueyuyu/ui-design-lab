import { kits } from "./kits.js";
import { ChooseSuite } from "./DesignDraft.jsx";
import { ArrowRight, ArrowUpRight, Circle, CircleHalf, MagnifyingGlass, Moon, Stack, Sun, X } from "@phosphor-icons/react";
import { useDirectory } from "./useDirectory.js";
import { useEffect, useMemo } from "react";
import { recordEvent } from "./telemetry.js";
import { SuiteCover } from "./SuiteCover.jsx";
import { filterSuites, suiteStatusLabels } from "./catalog-data.js";
import { PublicPageHeading } from "./PublicPageHeading.jsx";

function SuiteCard({ suite, onOpenSuite }) {
  const preview = suite.selection?.scenePreview;
  const examples = kits.filter(kit => kit.preferred === suite.id);
  const ModeIcon = suite.modes.length > 1 ? CircleHalf : suite.modes[0] === "dark" ? Moon : Sun;
  return (
    <article className="catalog-card" data-suite-id={suite.id}>
      <div className="catalog-card__preview">
        <SuiteCover suite={suite} presentation="scene" />
        {preview && <span className="catalog-concept">概念图 · {preview.title}</span>}
        <button className="catalog-card__preview-link" type="button" onClick={() => onOpenSuite(suite.id, 'components')} aria-label={`预览 ${suite.displayName} 套系`}><span className="catalog-card__preview-action">查看组件目录 <ArrowRight size={15} aria-hidden="true" /></span></button>
      </div>
      <div className="catalog-card__body">
        <div className="catalog-card__heading">
          <h2><span className="catalog-card__name">{suite.displayName}</span>{" "}<span className="catalog-card__localized"><span aria-hidden="true">/</span> {suite.localizedName}</span></h2>
          <ChooseSuite suite={suite} />
        </div>
        <p>{suite.selection?.summary ?? suite.description}</p>
        <div className="catalog-card__meta">
          <span data-status={suite.status}><Circle className="catalog-card__status-icon" size={12} weight="fill" aria-hidden="true" />{suiteStatusLabels[suite.status]}</span>
          <span><Stack size={18} aria-hidden="true" />{suite.capabilities.components.length} 类组件</span>
          <span className="catalog-card__mode" data-mode={suite.modes.length > 1 ? "mixed" : suite.modes[0]}><ModeIcon size={16} weight="duotone" aria-hidden="true" />{suite.modes.map(mode => mode === "light" ? "浅色" : "深色").join(" / ")}</span>
          <span className="catalog-card__version">v{suite.version}</span>
        </div>
        <div className="catalog-actions">
          {examples.length > 0 && (
            <a href={examples.length === 1 ? `#/scenes/${examples[0].id}` : `#/systems/${suite.id}/patterns`}
              title={examples.map(example => example.title).join("、")}>体验示例{examples.length > 1 && ` (${examples.length})`}</a>
          )}
          <button type="button" onClick={() => onOpenSuite(suite.id, "components")} aria-label={`进入 ${suite.displayName}`}>查看组件</button>
          {suite.status !== "draft" && <a href={`#/usage?suite=${suite.id}`}>用于我的项目<ArrowUpRight size={15} aria-hidden="true" /></a>}
        </div>
      </div>
    </article>
  );
}

export function SuiteCatalog({ suites, onOpenSuite }) {
  useEffect(() => recordEvent("catalog_view"), []);
  const [{query, mode}, change] = useDirectory("systems", {query: "", mode: "all"});
  const setQuery = query => change({query});
  const matches = useMemo(() => filterSuites(suites, query), [suites, query]);
  const filteredSuites = matches.filter(item => mode === "all" || item.modes.includes(mode));
  const single = filteredSuites.length === 1 ? filteredSuites[0] : null;
  return (
    <main className="catalog-page public-container">
      <PublicPageHeading className="catalog-intro" id="suite-directory-title" title="探索设计体系" description="为你的产品，找到合适的设计语言。" />
      <section id="suite-directory" aria-labelledby="suite-directory-title">
        <div className="catalog-toolbar">
          <div className="lab-filters" role="group" aria-label="按外观筛选">
            {[["all","全部"], ["light","浅色"], ["dark","深色"]].map(([key, label]) =>
              <button key={key} type="button" className="lab-filter" aria-pressed={mode === key}
                onClick={() => change({mode: key})}>{label}
                <small>{matches.filter(item => key === "all" || item.modes.includes(key)).length}</small>
              </button>)}
          </div>
          <label className="catalog-search"><MagnifyingGlass size={23} aria-hidden="true" /><input aria-label="搜索全部套系" placeholder="搜索设计体系或场景关键词…" value={query} onChange={event => setQuery(event.target.value)} />{query && <button type="button" onClick={() => setQuery("")} aria-label="清除搜索"><X size={18} aria-hidden="true" /></button>}</label>
        </div>
        <div className="catalog-grid">{filteredSuites.map(suite => <SuiteCard key={suite.id} suite={suite} onOpenSuite={onOpenSuite} />)}</div>
        {filteredSuites.length === 0 && <div className="catalog-empty"><h2>没有找到匹配的设计系统</h2><p>试试其他名称或场景关键词。</p><button type="button" onClick={() => change({query: "", mode: "all"})}>重置筛选</button></div>}
        <p className="catalog-result" role="status">{query || mode !== "all" ? `找到 ${filteredSuites.length} 套设计系统` : `共 ${suites.length} 套独立设计系统`}</p>
      </section>
      <footer className="catalog-footer"><p>场景展示设计语言，具体可用能力以套系文档为准。</p>{single?.status !== "draft" && filteredSuites.length > 0 && (
        <a href={single ? `#/usage?suite=${single.id}` : "#/usage"}>{single ? `使用${single.localizedName}` : "选择套系开始设计"} <ArrowUpRight size={16} aria-hidden="true" /></a>
      )}</footer>
    </main>
  );
}

import { createContext, lazy, Suspense, useContext, useEffect, useState } from "react";
import { BookmarkSimple, Check, Plus, Stack } from "@phosphor-icons/react";
import { designLanguages, glossaryTerms } from "../registry/glossary.js";
import { getSuiteById, suites } from "../registry/suites.js";
import { kits } from "./kits.js";
import { emptyPlan, normalizePlan } from "./design-plan.js";
import { LoadBoundary } from "./LoadBoundary.jsx";
import "./design-plan.css";

export { emptyWords } from "./design-plan.js";
const PlanDialog = lazy(() => import("./PlanDialog.jsx"));
const storageKey = "ui-lab.design-draft.v1";
const DraftContext = createContext(null);
const registry = { suites, kits, terms: glossaryTerms, languages: designLanguages };

function readDraft() {
  try {
    return normalizePlan(JSON.parse(localStorage.getItem(storageKey)), registry);
  } catch {
    return emptyPlan;
  }
}

export function DesignDraftProvider({ children }) {
  const [draft, setDraft] = useState(readDraft);
  const [saved, setSaved] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const refresh = event => {
      if (event.key === storageKey || event.key === null) setDraft(readDraft());
    };
    const close = () => setOpen(false);
    window.addEventListener("storage", refresh);
    window.addEventListener("hashchange", close);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("hashchange", close);
    };
  }, []);

  const update = changes => {
    const next = { ...draft, ...changes };
    setDraft(next);
    try {
      if (changes === emptyPlan) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, JSON.stringify(next));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  };
  const count = Number(Boolean(draft.suiteId)) + draft.effects.length + draft.termIds.length + Number(Boolean(draft.languageId));
  return <DraftContext.Provider value={{ draft, update, saved, count, show: () => setOpen(true) }}>
    {children}
    {open && <LoadBoundary><Suspense fallback={<p className="lab-toast" role="status">正在打开设计方案…</p>}>
      <PlanDialog close={() => setOpen(false)} />
    </Suspense></LoadBoundary>}
  </DraftContext.Provider>;
}

export const useDesignDraft = () => useContext(DraftContext);

export function PlanButton() {
  const { show, count, saved } = useDesignDraft();
  return <button type="button" className="plan-trigger" onClick={show} aria-haspopup="dialog"
    aria-label={`我的设计方案，已选 ${count} 项${saved ? "" : "，未保存"}`}>
    <Stack size={19} aria-hidden="true" />
    <span>我的<span>设计</span>方案</span><b>{count}</b>{!saved && <span>未保存</span>}
  </button>;
}

export function ChooseSuite({ suite, kit }) {
  const { draft, update, show } = useDesignDraft();
  if (suite.status === "draft") return null;
  const current = getSuiteById(draft.suiteId);
  const same = current?.id === suite.id && (!kit || kit.id === draft.kitId);
  function choose() {
    if (same) return show();
    if (current && current.id !== suite.id &&
        !window.confirm(`将「${current.localizedName}」换为「${suite.localizedName}」？交互和词袋会保留，原套系的示例会移除。`)) return;
    update({ suiteId: suite.id, kitId: kit?.preferred === suite.id ? kit.id : null });
  }
  const Icon = same ? Check : Plus;
  const text = same ? "已选用" : "加入方案";
  return <button type="button" className="plan-add" data-active={same} onClick={choose}
    aria-label={same ? `已选用${suite.localizedName}，查看我的设计方案` : `将${suite.localizedName}加入方案`}>
    <Icon size={16} aria-hidden="true" />{text}
  </button>;
}

export function ChooseEffect({ item, variant = "classic", compact = false }) {
  const { draft, update } = useDesignDraft();
  const chosen = draft.effects.find(effect => effect.id === item.id);
  const style = item.cleanPath && variant === "clean" ? "clean" : "classic";
  const same = chosen?.variant === style;
  const action = same ? "移出方案" : chosen ? "更新为 " + (style === "clean" ? "Clean" : "Classic") : "加入方案";
  const label = item.title + " · " + action;
  const toggle = () => {
    const effect = { id: item.id, variant: style };
    const effects = same ? draft.effects.filter(entry => entry !== chosen)
      : chosen ? draft.effects.map(entry => entry === chosen ? effect : entry) : [...draft.effects, effect];
    update({ effects });
  };
  return <button type="button" className={compact ? "plan-add is-icon" : "plan-add"} aria-label={label}
    title={label} data-active={same} onClick={toggle}>
    <BookmarkSimple weight={same ? "fill" : "regular"} size={17} aria-hidden="true" />
    {!compact && (same ? "已加入 · 移除" : action)}
  </button>;
}

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight, Copy, DownloadSimple, X } from "@phosphor-icons/react";
import { getSuiteById } from "../registry/suites.js";
import { getTermById, getLanguageById } from "../registry/glossary.js";
import { getRecipeById } from "../registry/recipes.js";
import { getRecipeComponentMeta } from "./recipe-components.jsx";
import { getAffectComponentById } from "./affectui-catalog.jsx";
import { kits } from "./kits.js";
import { copyText } from "./copyText.js";
import { downloadText } from "./workbench/demo-data.js";
import { useDesignDraft } from "./draft-context.js";
import { buildPlanInstruction, describeEffect, emptyPlan } from "./design-plan.js";

function PlanSection({ title, href, action, close, children }) {
  return <section>
    <div className="plan-row"><h3>{title}</h3>
      <a href={href} onClick={close}>{action}<ArrowUpRight size={14} aria-hidden="true" /></a>
    </div>
    {children}
  </section>;
}

function Pick({ title, href, hint, remove, close }) {
  return <div className="plan-pick">
    {href ? <a href={href} onClick={close}>{title}</a> : <span>{title}</span>}
    {hint && <small>{hint}</small>}
    <button type="button" onClick={remove} aria-label={`移除${title}`}><X size={15} /></button>
  </div>;
}

export default function PlanDialog({ close }) {
  const { draft, update, saved, count } = useDesignDraft();
  const modal = useRef(null);
  const preview = useRef(null);
  const [notice, setNotice] = useState("");
  const [expanded, setExpanded] = useState(false);
  const suite = getSuiteById(draft.suiteId);
  const kit = kits.find(item => item.id === draft.kitId && item.preferred === suite?.id);
  const terms = draft.termIds.map(getTermById).filter(Boolean);
  const language = getLanguageById(draft.languageId);
  const effects = draft.effects.map(entry => describeEffect(entry, {
    component: getAffectComponentById(entry.id), recipe: getRecipeById(entry.id),
    meta: getRecipeComponentMeta(entry.id)
  }));
  const prompt = buildPlanInstruction({ suite, kit, effects, terms, language, goal: draft.goal });

  useLayoutEffect(() => {
    const dialog = modal.current;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener?.isConnected) opener.focus({preventScroll: true});
    };
  }, []);
  useEffect(() => { setNotice(""); }, [prompt]);
  const copy = async () => {
    try {
      await copyText(prompt);
      setNotice("指令已复制，可粘贴给 Agent。");
    } catch {
      setExpanded(true);
      setNotice("复制受限，请手动复制已选中的文字。");
      requestAnimationFrame(() => preview.current?.select());
    }
  };
  const clear = () => {
    if (!window.confirm("清空本机的设计方案、词袋和项目需求？")) return;
    update(emptyPlan);
    setExpanded(false);
  };

  return <dialog ref={modal} className="plan-panel" aria-labelledby="plan-title"
    onCancel={close} onClick={event => { if (event.target === modal.current) close(); }}>
    <div className="plan-layout">
      <header className="plan-row">
        <div><h2 id="plan-title">我的设计方案</h2>
          <p role="status">{saved ? "自动保存在当前浏览器" : "本机存储不可用，刷新前请导出指令"}</p>
        </div>
        <button className="plan-close" type="button" aria-label="关闭设计方案" onClick={close}><X size={21} /></button>
      </header>
      <div className="plan-scroll">
        <label>项目需求
          <textarea rows={3} value={draft.goal} placeholder="例如，做一个能查看每月预算和扣款提醒的记账应用"
            onChange={event => update({ goal: event.target.value })} />
        </label>
        <PlanSection title="基础套系" href="#/systems" action={suite ? "更换套系" : "选择套系"} close={close}>
          {suite ? <>
            <Pick title={suite.localizedName} hint={suite.id} href={`#/systems/${suite.id}/components`}
              close={close} remove={() => update({suiteId: null, kitId: null})} />
            {kit && <Pick title={kit.title} hint="参考示例" href={`#/scenes/${kit.id}`} close={close}
              remove={() => update({kitId: null})} />}
          </> : <p>选一套设计语言，确定配色、字阶和组件规则。</p>}
        </PlanSection>
        <PlanSection title={`交互方案 · ${effects.length}`} href="#/recipes" action="挑选交互" close={close}>
          {effects.map(item => <Pick key={item.id} title={item.title}
            hint={item.missing ? "请移除" : item.reference ? "仅参考" : item.style || "还原组件"}
            href={!item.missing && `#/recipes/${item.id}${item.style === "Clean" ? "?style=clean" : ""}`} close={close}
            remove={() => update({ effects: draft.effects.filter(entry => entry.id !== item.id) })} />)}
          {!effects.length && <p>可加入多个动效、控件或视觉参考。</p>}
        </PlanSection>
        <PlanSection title="表达词典" href="#/glossary" action="编辑词袋" close={close}>
          {language && <Pick title={language.name} hint="补充风格" remove={() => update({languageId: null})} />}
          <div className="plan-tags">{terms.map(term =>
            <Pick key={term.id} title={term.term} href={`#/glossary/${term.id}`} close={close}
              remove={() => update({termIds: draft.termIds.filter(id => id !== term.id)})} />)}
          </div>
          {!language && !terms.length && <p>可补充动效手感、布局密度和视觉风格。</p>}
        </PlanSection>
        <button type="button" className="plan-clear" disabled={!count && !draft.goal} onClick={clear}>清空整个方案</button>
        {prompt && expanded && <textarea ref={preview} className="plan-output" readOnly value={prompt}
          aria-label="完整设计指令" rows={10} />}
      </div>
      <footer>
        <p role="status">{notice || (!suite ? "选择基础套系后即可生成完整指令。" : !prompt ? "请先移除失效的交互方案。" :
          `已选 ${count} 项，交互与词袋将一并交给 Agent。`)}</p>
        <div className="plan-row">
          <button type="button" disabled={!prompt} aria-expanded={expanded} onClick={() => {
            setExpanded(!expanded);
            if (!expanded) requestAnimationFrame(() => preview.current?.focus());
          }}>{expanded ? "收起预览" : "预览指令"}</button>
          <button type="button" disabled={!prompt} aria-label="下载设计指令" title="下载设计指令"
            onClick={() => downloadText("UI-Design-Lab-" + suite.id + ".txt", prompt, "text/plain;charset=utf-8")}>
            <DownloadSimple size={18} /></button>
          <button type="button" className="plan-primary" disabled={!prompt} onClick={copy}>
            <Copy size={18} aria-hidden="true" />复制完整指令</button>
        </div>
      </footer>
    </div>
  </dialog>;
}

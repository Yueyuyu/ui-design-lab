import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpenText,
  Check,
  Command,
  Copy,
  Cube,
  MagnifyingGlass,
  Plus,
  SlidersHorizontal,
  Sparkle,
  Swatches,
  X
} from "@phosphor-icons/react";
import { suites } from "../registry/suites.js";
import { recipes } from "../registry/recipes.js";
import { designLanguages, glossaryTerms } from "../registry/glossary.js";
import { affectComponents, loadAffectSource } from "./affectui-catalog.jsx";
import { getRecipeComponentMeta, loadRecipeComponentSource } from "./recipe-components.jsx";
import { buildRecipeAgentPrompt } from "./recipe-utils.js";
import { copyText } from "./copyText.js";
import { useDesignDraft } from "./draft-context.js";
import "./command-palette.css";

function navigateHash(hash) {
  window.history.pushState(null, "", hash);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

export function CommandPalette({ open, onClose, onNotify }) {
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedId, setCopiedId] = useState("");
  const { draft, update, show: showPlan } = useDesignDraft();

  useLayoutEffect(() => {
    const node = dialogRef.current;
    if (!open || !node) return undefined;
    const opener = document.activeElement;
    if (!node.open) node.showModal();
    setQuery("");
    setActiveIndex(0);
    requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      if (node.open) node.close();
      if (opener?.isConnected && typeof opener.focus === "function") {
        opener.focus({ preventScroll: true });
      }
    };
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (...fields) =>
      !q || fields.filter(Boolean).join(" ").toLowerCase().includes(q);

    const suiteResults = suites
      .filter((s) =>
        match(
          s.id,
          s.displayName,
          s.localizedName,
          s.styleLabel,
          s.description,
          s.selection?.summary,
          ...(s.tags ?? []),
          ...(s.selection?.keywords ?? []),
          s.modes?.includes("dark") ? "深色 暗色 dark" : "浅色 light"
        )
      )
      .slice(0, q ? 8 : 4)
      .map((s) => ({
        key: `suite-${s.id}`,
        group: "整套风格",
        icon: Swatches,
        swatch: s.swatches?.[1] ?? s.swatches?.[0] ?? "#334155",
        title: `${s.localizedName} · ${s.displayName}`,
        subtitle: s.selection?.summary ?? s.styleLabel,
        href: `#/systems/${s.id}/components`,
        suiteId: s.status !== "draft" ? s.id : null,
        selected: draft.suiteId === s.id
      }));

    const componentResults = [
      ...affectComponents.map((c) => ({
        key: `comp-${c.id}`,
        group: "单文件组件",
        icon: Cube,
        title: `${c.title} · ${c.zhTitle}`,
        subtitle: c.summary,
        href: `#/recipes/${c.id}`,
        searchBlob: [c.id, c.title, c.zhTitle, c.summary, ...(c.tags ?? [])].join(" "),
        copyCode: () => loadAffectSource(c, "classic")
      })),
      ...recipes.map((r) => {
        const meta = getRecipeComponentMeta(r.id);
        return {
          key: `recipe-${r.id}`,
          group: meta ? "单文件组件" : "视觉灵感",
          icon: Cube,
          title: r.title,
          subtitle: r.summary,
          href: `#/recipes/${r.id}`,
          searchBlob: [r.id, r.title, r.subtitle, r.summary, ...(r.tags ?? []), r.source?.handle].join(" "),
          copyCode: meta
            ? () => loadRecipeComponentSource(r.id)
            : () => Promise.resolve(buildRecipeAgentPrompt(r))
        };
      })
    ]
      .filter((entry) => match(entry.searchBlob))
      .slice(0, q ? 12 : 6);

    const termResults = [
      ...glossaryTerms.map((t) => ({
        key: `term-${t.id}`,
        group: "表达词典",
        icon: BookOpenText,
        title: `${t.term} (${t.en})`,
        subtitle: t.plain,
        href: `#/glossary/${t.id}`,
        termId: t.id,
        selected: draft.termIds.includes(t.id),
        searchBlob: [t.id, t.term, t.en, t.plain, t.when, t.prompt].join(" ")
      })),
      ...designLanguages.map((l) => ({
        key: `lang-${l.id}`,
        group: "风格锚点",
        icon: Sparkle,
        title: l.name,
        subtitle: l.mood,
        href: `#/glossary`,
        languageId: l.id,
        selected: draft.languageId === l.id,
        searchBlob: [l.id, l.name, l.mood, l.signature, l.bestFor].join(" ")
      }))
    ]
      .filter((entry) => match(entry.searchBlob))
      .slice(0, q ? 10 : 4);

    const toolResults = [
      {
        key: "tool-compare",
        group: "工作台工具",
        icon: SlidersHorizontal,
        title: "同场景 A/B 双套系对比工作台",
        subtitle: "保留同一份业务表单与表格数据切换不同设计语言",
        href: "#/compare",
        searchBlob: "同场景对比 compare ab 比较"
      },
      {
        key: "tool-usage",
        group: "工作台工具",
        icon: ArrowRight,
        title: "项目接入与组件包下载指南",
        subtitle: "复制 Agent 接入指令或下载本地 Starter / tgz 组件包",
        href: "#/usage",
        searchBlob: "使用方式 usage 接入 下载 starter npm"
      },
      {
        key: "tool-plan",
        group: "工作台工具",
        icon: Sparkle,
        title: "打开我的 AI 设计方案清单",
        subtitle: "查看或导出已选的基础套系、单文件组件与手感词条",
        onSelect: () => {
          onClose();
          showPlan();
        },
        searchBlob: "我的设计方案 配方 清单 导出 prompt"
      }
    ].filter((entry) => !q || match(entry.title, entry.subtitle, entry.searchBlob));

    return [...suiteResults, ...componentResults, ...termResults, ...toolResults];
  }, [query, draft.suiteId, draft.termIds, draft.languageId, onClose, showPlan]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const activateItem = (item) => {
    if (!item) return;
    if (item.onSelect) {
      item.onSelect();
      return;
    }
    onClose();
    if (item.href) navigateHash(item.href);
  };

  const handleQuickAction = async (event, item) => {
    event.stopPropagation();
    if (item.copyCode) {
      try {
        const text = await item.copyCode();
        await copyText(text);
        setCopiedId(item.key);
        onNotify?.(`已复制「${item.title.split(" · ")[0]}」源码`);
        window.setTimeout(() => setCopiedId(""), 1400);
      } catch {
        // ignore clipboard denial
      }
      return;
    }
    if (item.termId) {
      const exists = draft.termIds.includes(item.termId);
      update({
        termIds: exists
          ? draft.termIds.filter((id) => id !== item.termId)
          : [...draft.termIds, item.termId]
      });
      return;
    }
    if (item.languageId) {
      update({ languageId: draft.languageId === item.languageId ? null : item.languageId });
      return;
    }
    if (item.suiteId) {
      update({ suiteId: draft.suiteId === item.suiteId ? null : item.suiteId, kitId: null });
    }
  };

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      className="cmdk-dialog"
      aria-label="全局快速检索"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div
        className="cmdk-panel"
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setActiveIndex((i) => (items.length ? (i + 1) % items.length : 0));
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActiveIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
          } else if (event.key === "Enter" && items[activeIndex]) {
            event.preventDefault();
            activateItem(items[activeIndex]);
          }
        }}
      >
        <div className="cmdk-searchRow">
          <MagnifyingGlass size={19} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜组件、设计风格或大白话（如：日历、Tool Call、晃动、苹果风）…"
            aria-label="全局搜索输入框"
          />
          {query && (
            <button type="button" className="cmdk-clear" aria-label="清空搜索词" onClick={() => setQuery("")}>
              <X size={15} aria-hidden="true" />
            </button>
          )}
          <kbd className="cmdk-kbd">ESC</kbd>
        </div>

        <div className="cmdk-list" role="listbox" aria-label="搜索结果">
          {items.length === 0 ? (
            <div className="cmdk-empty">
              <p>没有找到与“{query}”相关的风格、组件或表达词</p>
              <small>试试搜“弹簧”“模糊”“暗色”“OTP”“小组件”或“对比”</small>
            </div>
          ) : (
            items.map((item, index) => {
              const Icon = item.icon;
              const isActive = index === activeIndex;
              const showGroupHead = index === 0 || items[index - 1].group !== item.group;
              return (
                <div key={item.key}>
                  {showGroupHead && <div className="cmdk-groupLabel">{item.group}</div>}
                  <div
                    role="option"
                    aria-selected={isActive}
                    className={`cmdk-item ${isActive ? "is-active" : ""}`}
                    onPointerEnter={() => setActiveIndex(index)}
                    onClick={() => activateItem(item)}
                  >
                    <span className="cmdk-item__icon">
                      {item.swatch ? (
                        <i className="cmdk-swatch" style={{ backgroundColor: item.swatch }} />
                      ) : (
                        <Icon size={17} aria-hidden="true" />
                      )}
                    </span>
                    <span className="cmdk-item__body">
                      <strong>{item.title}</strong>
                      <small>{item.subtitle}</small>
                    </span>

                    {item.copyCode && (
                      <button
                        type="button"
                        className={`cmdk-quickBtn ${copiedId === item.key ? "is-done" : ""}`}
                        onClick={(e) => handleQuickAction(e, item)}
                      >
                        {copiedId === item.key ? <Check size={13} weight="bold" /> : <Copy size={13} />}
                        <span>{copiedId === item.key ? "已复制" : "复制源码"}</span>
                      </button>
                    )}

                    {(item.termId || item.languageId || item.suiteId) && (
                      <button
                        type="button"
                        className={`cmdk-quickBtn ${item.selected ? "is-done" : ""}`}
                        onClick={(e) => handleQuickAction(e, item)}
                      >
                        {item.selected ? <Check size={13} weight="bold" /> : <Plus size={13} weight="bold" />}
                        <span>{item.selected ? "已在配方" : item.suiteId ? "设为基底" : "加入配方"}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <footer className="cmdk-foot">
          <span>↑↓ 选择 · Enter 打开</span>
          <span>右侧快捷按钮可直接复制 .tsx 源码或加入底部 AI 配方栏</span>
        </footer>
      </div>
    </dialog>
  );
}

export function CommandPaletteTrigger({ onOpen }) {
  return (
    <button
      type="button"
      className="cmdk-trigger"
      onClick={onOpen}
      aria-label="全局搜索组件、风格或表达词（快捷键 Command+K）"
    >
      <MagnifyingGlass size={16} aria-hidden="true" />
      <span className="cmdk-trigger__placeholder">快搜组件与灵感…</span>
      <kbd>
        <Command size={11} aria-hidden="true" />K
      </kbd>
    </button>
  );
}

import { useDirectory } from "./useDirectory.js";
import { emptyWords } from "./design-plan.js";
import { useDesignDraft } from "./draft-context.js";
import { useEffect, useMemo } from "react";
import {
  ArrowUpRight,
  Check,
  MagnifyingGlass,
  Plus,
  Sparkle,
  Trash,
  X
} from "@phosphor-icons/react";
import {
  designLanguages,
  getLanguageById,
  getTermById,
  glossaryCategories,
  glossaryTerms
} from "../registry/glossary.js";
import { getRecipeById } from "../registry/recipes.js";
import { composeGlossaryPrompt, filterGlossaryTerms } from "./glossary-utils.js";
import { GlossaryVisualDemo } from "./GlossaryVisualDemo.jsx";
import { PublicCopyButton } from "./PublicCopyButton.jsx";
import { PublicPageHeading } from "./PublicPageHeading.jsx";
import "./public-pages.css";
import "./glossary.css";

export function GlossaryDirectory({ termId = null, onNotify }) {
  const [{ query, category }, change] = useDirectory("glossary", { query: "", category: "all" });
  const { draft, update, saved } = useDesignDraft();
  const { goal, termIds: selectedTermIds, languageId: selectedLanguageId } = draft;
  const setSelectedLanguageId = (languageId) => update({ languageId });

  useEffect(() => {
    if (!termId) return;
    change({ query: "", category: "all" });
    window.requestAnimationFrame(() => {
      document.getElementById(`term-${termId}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    });
  }, [termId]);

  const visibleTerms = useMemo(
    () => filterGlossaryTerms(glossaryTerms, { query, category }),
    [query, category]
  );

  const selectedTerms = useMemo(
    () => selectedTermIds.map((id) => getTermById(id)).filter(Boolean),
    [selectedTermIds]
  );
  const selectedLanguage = useMemo(
    () => (selectedLanguageId ? getLanguageById(selectedLanguageId) : null),
    [selectedLanguageId]
  );

  const hasSelection = selectedTerms.length > 0 || Boolean(selectedLanguage) || goal.trim().length > 0;
  const composedPrompt = useMemo(
    () => composeGlossaryPrompt({ selectedTerms, selectedLanguage, goal }),
    [selectedTerms, selectedLanguage, goal]
  );

  const toggleTerm = (id) => {
    update({
      termIds: selectedTermIds.includes(id)
        ? selectedTermIds.filter((item) => item !== id)
        : [...selectedTermIds, id]
    });
  };

  const clearComposer = () => {
    update(emptyWords);
  };

  return (
    <main className="public-page public-container glossary-page">
      <PublicPageHeading
        id="glossary-title"
        title="UI 表达词典与设计语言速查"
        description="用微动效小示意一眼看懂专业 UI 手感，勾选心仪词条与风格锚点即可在右侧配方台实时生成 AI 指令。"
      />

      <div className="glossary-studio">
        {/* 左栏：可视化微动效词卡 + 设计语言速查 */}
        <div className="glossary-main">
          <section className="glossary-section glossary-section--first" aria-labelledby="glossary-terms-heading">
            <div className="glossary-toolbar">
              <div className="lab-filters glossary-pills" role="group" aria-label="按维度筛选高频词">
                <button
                  type="button"
                  className="lab-filter"
                  aria-pressed={category === "all"}
                  onClick={() => change({ category: "all" })}
                >
                  <span>全部词条</span>
                  <small>{glossaryTerms.length}</small>
                </button>
                {glossaryCategories.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="lab-filter"
                    aria-pressed={category === item.id}
                    onClick={() => change({ category: item.id })}
                  >
                    <span>{item.label}</span>
                    <small>{glossaryTerms.filter((term) => term.category === item.id).length}</small>
                  </button>
                ))}
              </div>

              <label className="catalog-search glossary-search">
                <MagnifyingGlass size={18} aria-hidden="true" />
                <input
                  aria-label="搜索 UI 高频词或大白话"
                  placeholder="搜大白话或术语，如：晃动、模糊、太挤…"
                  value={query}
                  onChange={(event) => change({ query: event.target.value })}
                />
                {query ? (
                  <button type="button" aria-label="清除词典搜索" onClick={() => change({ query: "" })}>
                    <X size={16} aria-hidden="true" />
                  </button>
                ) : null}
              </label>
            </div>

            <h2 id="glossary-terms-heading" className="public-sr-only">高频 UI 表达词典</h2>

            {visibleTerms.length > 0 ? (
              <div className="glossary-grid">
                {visibleTerms.map((item) => {
                  const selected = selectedTermIds.includes(item.id);
                  const linkedRecipes = (item.relatedRecipes ?? [])
                    .map((id) => getRecipeById(id))
                    .filter(Boolean);

                  return (
                    <article
                      key={item.id}
                      id={`term-${item.id}`}
                      data-term-id={item.id}
                      className={`term-card ${selected ? "is-selected" : ""} ${termId === item.id ? "is-highlighted" : ""}`}
                    >
                      <GlossaryVisualDemo termId={item.id} />

                      <div className="term-card__body">
                        <div className="term-card__top">
                          <div>
                            <h3>{item.term}</h3>
                            <span className="term-card__en">{item.en}</span>
                          </div>
                          <button
                            type="button"
                            className={`term-card__pick ${selected ? "is-selected" : ""}`}
                            aria-pressed={selected}
                            onClick={() => toggleTerm(item.id)}
                          >
                            {selected ? (
                              <>
                                <Check size={13} weight="bold" aria-hidden="true" />
                                <span>已加入</span>
                              </>
                            ) : (
                              <>
                                <Plus size={13} weight="bold" aria-hidden="true" />
                                <span>加入词袋</span>
                              </>
                            )}
                          </button>
                        </div>

                        <p className="term-card__plain">{item.plain}</p>

                        <div className="term-card__foot">
                          <div className="term-card__links">
                            {linkedRecipes.slice(0, 2).map((recipe) => (
                              <a key={recipe.id} href={`#/recipes/${recipe.id}`}>
                                看案例：{recipe.title} <ArrowUpRight size={12} aria-hidden="true" />
                              </a>
                            ))}
                          </div>
                          <PublicCopyButton
                            text={item.prompt}
                            label={`复制 ${item.term} 指令`}
                            onCopy={() => onNotify?.(`已复制「${item.term}」描述句`)}
                          />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="catalog-empty">
                <h2>没有找到匹配的词条</h2>
                <p>试试更口语的词，比如“留白”“数字”“菜单”“阴影”。</p>
                <button
                  type="button"
                  onClick={() => {
                    change({ query: "", category: "all" });
                  }}
                >
                  重置筛选
                </button>
              </div>
            )}
          </section>

          <section className="glossary-section" aria-labelledby="glossary-languages-heading">
            <div className="glossary-section__head">
              <div>
                <h2 id="glossary-languages-heading">整体设计语言锚点（7 套常见气质）</h2>
                <p>选定一个最接近你心目中基调的产品风格当锚点，再叠加左侧局部手感词条。</p>
              </div>
            </div>

            <div className="language-grid">
              {designLanguages.map((lang) => {
                const picked = selectedLanguageId === lang.id;
                return (
                  <article
                    key={lang.id}
                    className={`language-card ${picked ? "is-selected" : ""}`}
                    data-language-id={lang.id}
                  >
                    <div className="language-card__head">
                      <div>
                        <h3>{lang.name}</h3>
                        <p className="language-card__mood">{lang.mood}</p>
                      </div>
                      <button
                        type="button"
                        className={`term-card__pick ${picked ? "is-selected" : ""}`}
                        aria-pressed={picked}
                        onClick={() => setSelectedLanguageId(picked ? null : lang.id)}
                      >
                        {picked ? (
                          <>
                            <Check size={13} weight="bold" aria-hidden="true" />
                            <span>已选锚点</span>
                          </>
                        ) : (
                          <>
                            <Plus size={13} weight="bold" aria-hidden="true" />
                            <span>选为锚点</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p className="language-card__sig">{lang.signature}</p>
                    <p className="language-card__best"><strong>适合：</strong>{lang.bestFor}</p>

                    <div className="language-card__footer">
                      <div className="language-card__links">
                        {lang.suiteId ? (
                          <a href={`#/systems/${lang.suiteId}/components`} className="public-text-link">
                            对应套系 <ArrowUpRight size={14} aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="language-card__hint">局部风格方向</span>
                        )}
                        {(lang.relatedRecipes ?? []).slice(0, 2).map((id) => {
                          const recipe = getRecipeById(id);
                          if (!recipe) return null;
                          return (
                            <a key={id} href={`#/recipes/${id}`} className="language-card__recipeChip">
                              {recipe.title}
                            </a>
                          );
                        })}
                      </div>
                      <PublicCopyButton
                        text={lang.anchorPrompt}
                        label={`复制 ${lang.name} 锚点描述`}
                        onCopy={() => onNotify?.(`已复制「${lang.name}」锚点描述`)}
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>

        {/* 右侧吸顶跟随：AI 需求词袋拼装器 */}
        <aside className={`glossary-composer ${hasSelection ? "is-active" : ""}`} aria-label="AI 需求词袋拼装器">
          <div className="glossary-composer__head">
            <div>
              <h2>
                <Sparkle size={17} weight="fill" aria-hidden="true" />
                需求词袋配方台
              </h2>
              <p>
                {hasSelection
                  ? `已选 ${selectedLanguage ? "1 个锚点 + " : ""}${selectedTerms.length} 个词条，已同步至底部配方栏。`
                  : "点选左侧词卡或风格锚点，实时拼装可直接喂给 AI 的 UI 指令。"}
              </p>
            </div>
            {hasSelection && (
              <div className="glossary-composer__actions">
                <button type="button" className="public-button public-button--small" onClick={clearComposer}>
                  <Trash size={14} aria-hidden="true" />
                  清空
                </button>
                <PublicCopyButton
                  text={composedPrompt}
                  label="复制拼装好的 AI 描述"
                  onCopy={() => onNotify?.("已复制拼装好的 UI 需求描述")}
                />
              </div>
            )}
          </div>

          {!saved && <p role="alert" className="glossary-alert">本机存储不可用，刷新前请复制需求。</p>}

          <label className="glossary-goal-field">
            <span>一句话写下你想做什么界面（选填）</span>
            <input
              type="text"
              value={goal}
              onChange={(event) => update({ goal: event.target.value })}
              placeholder="例如：管理个人月度订阅与扣款提醒的小工具"
            />
          </label>

          {(selectedLanguage || selectedTerms.length > 0) && (
            <div className="glossary-selected-chips" aria-label="已选词条与语言">
              {selectedLanguage && (
                <button
                  type="button"
                  className="glossary-selected-chip glossary-selected-chip--lang"
                  onClick={() => setSelectedLanguageId(null)}
                >
                  <span>锚点：{selectedLanguage.name}</span>
                  <X size={12} aria-hidden="true" />
                </button>
              )}
              {selectedTerms.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="glossary-selected-chip"
                  onClick={() => toggleTerm(item.id)}
                >
                  <span>{item.term}</span>
                  <X size={12} aria-hidden="true" />
                </button>
              ))}
            </div>
          )}

          {hasSelection ? (
            <pre className="glossary-composer__preview">{composedPrompt}</pre>
          ) : (
            <div className="glossary-composer__empty">
              <span>尚未勾选词条</span>
              <small>左侧点「+ 加入词袋」后在此实时预览完整提示词</small>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}

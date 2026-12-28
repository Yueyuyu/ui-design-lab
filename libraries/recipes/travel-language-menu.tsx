"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
} from "react";

/*
 * Travel Language Menu – a floating settings menu where switching languages feels like a trip,
 * in a single self-contained file (zero external dependencies).
 * Inspired by ozkan (@ozkanhancioglu) · https://x.com/ozkanhancioglu/status/2135008599252582621
 *
 * Every label cross-fades through a 240ms Gaussian blur instead of snapping, segmented controls
 * glide on a raised pill, and a subtle regional silhouette (Mount Fuji with drifting petals,
 * Istanbul domes & gulls, Paris Eiffel spire, Manhattan skyline, Sagrada spires, Jiangnan eaves)
 * rises gently in the menu's whitespace without obstructing foreground controls.
 */

export type LanguageCode = "en" | "ja" | "tr" | "fr" | "es" | "zh";

export type TravelLanguageMenuProps = {
  /** Initial language code */
  defaultLanguage?: LanguageCode;
  /** Controlled language code */
  language?: LanguageCode;
  onLanguageChange?: (code: LanguageCode) => void;
  /** Show quick language switcher chips below the menu card */
  showQuickChips?: boolean;
  /** Gently cycle through languages automatically (ideal for gallery thumbnails) */
  autoCycle?: boolean;
  /** Cycle interval in milliseconds when autoCycle is true */
  cycleInterval?: number;
  className?: string;
};

type LocaleEntry = {
  code: LanguageCode;
  nativeName: string;
  regionLabel: string;
  pricing: string;
  login: string;
  mcp: string;
  feedback: string;
  follow: string;
  theme: string;
  columns: string;
  language: string;
  accent: string;
};

const LOCALES: LocaleEntry[] = [
  {
    code: "en",
    nativeName: "English",
    regionLabel: "New York",
    pricing: "Pricing",
    login: "Log in",
    mcp: "MCP",
    feedback: "Feedback",
    follow: "Follow on X",
    theme: "Theme",
    columns: "Columns",
    language: "Language",
    accent: "#eab308",
  },
  {
    code: "ja",
    nativeName: "日本語",
    regionLabel: "Mount Fuji",
    pricing: "料金プラン",
    login: "ログイン",
    mcp: "MCP 連携",
    feedback: "フィードバック",
    follow: "X をフォロー",
    theme: "テーマ",
    columns: "カラム",
    language: "言語",
    accent: "#f472b6",
  },
  {
    code: "tr",
    nativeName: "Türkçe",
    regionLabel: "Istanbul",
    pricing: "Fiyatlar",
    login: "Giriş yap",
    mcp: "MCP",
    feedback: "Geri bildirim",
    follow: "X'te takip et",
    theme: "Tema",
    columns: "Sütun",
    language: "Dil",
    accent: "#38bdf8",
  },
  {
    code: "fr",
    nativeName: "Français",
    regionLabel: "Paris",
    pricing: "Tarifs",
    login: "Connexion",
    mcp: "MCP",
    feedback: "Retours",
    follow: "Suivre sur X",
    theme: "Thème",
    columns: "Colonnes",
    language: "Langue",
    accent: "#818cf8",
  },
  {
    code: "es",
    nativeName: "Español",
    regionLabel: "Barcelona",
    pricing: "Precios",
    login: "Entrar",
    mcp: "MCP",
    feedback: "Comentarios",
    follow: "Seguir en X",
    theme: "Tema",
    columns: "Columnas",
    language: "Idioma",
    accent: "#fb923c",
  },
  {
    code: "zh",
    nativeName: "中文",
    regionLabel: "Jiangnan",
    pricing: "价格方案",
    login: "登录",
    mcp: "MCP 协议",
    feedback: "意见反馈",
    follow: "在 X 上关注",
    theme: "主题",
    columns: "分栏",
    language: "语言",
    accent: "#34d399",
  },
];

/** Dual-layer 240ms Gaussian blur crossfade text morph */
function BlurMorphText({
  text,
  delay = 0,
  className,
}: {
  text: string;
  delay?: number;
  className?: string;
}) {
  const [current, setCurrent] = useState({ key: 0, value: text });
  const [leaving, setLeaving] = useState<{ key: number; value: string } | null>(null);

  if (text !== current.value) {
    setLeaving(current);
    setCurrent({ key: current.key + 1, value: text });
  }

  useEffect(() => {
    if (!leaving) return undefined;
    const timer = window.setTimeout(() => setLeaving(null), 320 + delay);
    return () => window.clearTimeout(timer);
  }, [leaving, delay]);

  const style = { "--tlm-delay": `${delay}ms` } as CSSProperties;

  return (
    <span className={["tlm-morph", className].filter(Boolean).join(" ")} style={style}>
      {leaving && (
        <span key={leaving.key} className="tlm-morph__out" aria-hidden="true">
          {leaving.value}
        </span>
      )}
      <span key={current.key} className={current.key > 0 ? "tlm-morph__in" : undefined}>
        {current.value}
      </span>
    </span>
  );
}

/** Delicate monochrome + soft-accent regional silhouette rising in menu whitespace */
function CountryWatermark({ code }: { code: LanguageCode }) {
  switch (code) {
    case "ja":
      return (
        <svg viewBox="0 0 180 120" className="tlm-sceneSvg" aria-hidden="true">
          {/* Soft sun halo */}
          <circle cx="128" cy="34" r="14" className="tlm-sceneAccent" opacity="0.24" />
          {/* Mount Fuji gentle slopes */}
          <path
            d="M16 114 C46 106, 68 76, 84 48 L98 48 C114 76, 136 106, 168 114 Z"
            className="tlm-sceneFill"
          />
          {/* Snow cap */}
          <path
            d="M84 48 L98 48 L107 64 L98 60 L91 66 L84 60 L76 64 Z"
            className="tlm-sceneCap"
          />
          {/* Falling sakura petals */}
          <ellipse cx="64" cy="34" rx="3.4" ry="1.9" transform="rotate(-24 64 34)" className="tlm-petal tlm-petal--1" />
          <ellipse cx="114" cy="26" rx="3" ry="1.7" transform="rotate(18 114 26)" className="tlm-petal tlm-petal--2" />
          <ellipse cx="78" cy="54" rx="2.8" ry="1.6" transform="rotate(32 78 54)" className="tlm-petal tlm-petal--3" />
          <ellipse cx="138" cy="58" rx="3.2" ry="1.8" transform="rotate(-18 138 58)" className="tlm-petal tlm-petal--2" />
        </svg>
      );

    case "tr":
      return (
        <svg viewBox="0 0 180 120" className="tlm-sceneSvg" aria-hidden="true">
          {/* Hagia Sophia / Bosphorus silhouette */}
          <path
            d="M28 114 L28 84 Q56 80 58 84 L58 114 Z M54 114 L54 76 C54 54, 106 54, 106 76 L106 114 Z M80 45 L80 54"
            className="tlm-sceneFill"
          />
          {/* Slender minarets */}
          <path d="M42 114 L44 38 L46 32 L48 38 L50 114 Z M112 114 L114 34 L116 28 L118 34 L120 114 Z" className="tlm-sceneFill" />
          {/* Gliding Bosphorus gulls */}
          <path d="M66 34 Q71 29 76 34 Q81 29 86 34" fill="none" strokeWidth="1.6" strokeLinecap="round" className="tlm-sceneStroke tlm-gull--1" />
          <path d="M126 44 Q130 40 134 44 Q138 40 142 44" fill="none" strokeWidth="1.5" strokeLinecap="round" className="tlm-sceneStroke tlm-gull--2" />
        </svg>
      );

    case "fr":
      return (
        <svg viewBox="0 0 180 120" className="tlm-sceneSvg" aria-hidden="true">
          {/* Eiffel spire silhouette */}
          <path
            d="M96 18 L99 18 L102 52 L109 82 L124 114 L111 114 C108 101, 87 101, 84 114 L71 114 L86 82 L93 52 Z"
            className="tlm-sceneFill"
          />
          <rect x="87" y="52" width="21" height="3.2" rx="1.5" className="tlm-sceneCap" />
          <rect x="81" y="80" width="33" height="3.5" rx="1.5" className="tlm-sceneCap" />
          {/* Drifting clouds */}
          <path d="M44 44 Q52 38 60 44 L68 44 Q73 44 73 48 L39 48 Q39 44 44 44 Z" className="tlm-sceneAccent" opacity="0.24" />
          <path d="M124 34 Q131 29 138 34 L145 34 Q149 34 149 38 L120 38 Z" className="tlm-sceneAccent" opacity="0.2" />
        </svg>
      );

    case "es":
      return (
        <svg viewBox="0 0 180 120" className="tlm-sceneSvg" aria-hidden="true">
          <circle cx="132" cy="36" r="15" className="tlm-sceneAccent" opacity="0.25" />
          {/* Sagrada spires */}
          <path
            d="M52 114 L56 54 L60 44 L64 54 L68 114 Z M74 114 L79 34 L84 22 L89 34 L94 114 Z M98 114 L103 42 L107 31 L111 42 L116 114 Z M120 114 L124 60 L128 50 L132 60 L136 114 Z"
            className="tlm-sceneFill"
          />
          <path d="M46 38 Q50 34 54 38 Q58 34 62 38" fill="none" strokeWidth="1.5" strokeLinecap="round" className="tlm-sceneStroke tlm-gull--1" />
        </svg>
      );

    case "zh":
      return (
        <svg viewBox="0 0 180 120" className="tlm-sceneSvg" aria-hidden="true">
          {/* Distant misty hills */}
          <path d="M18 114 Q56 76 96 114 Z M74 114 Q118 68 166 114 Z" className="tlm-sceneFill" opacity="0.65" />
          {/* Classical upturned pavilion eaves */}
          <path
            d="M64 62 Q96 46 128 62 L120 66 Q96 54 72 66 Z M56 80 Q96 63 136 80 L127 84 Q96 71 65 84 Z M74 84 L74 114 L80 114 L80 84 Z M112 84 L112 114 L118 114 L118 84 Z"
            className="tlm-sceneFill"
          />
          <circle cx="132" cy="86" r="3.2" className="tlm-sceneAccent" opacity="0.48" />
        </svg>
      );

    case "en":
    default:
      return (
        <svg viewBox="0 0 180 120" className="tlm-sceneSvg" aria-hidden="true">
          {/* Manhattan skyline + Empire spire */}
          <path
            d="M34 114 L34 76 L50 76 L50 114 Z M54 114 L54 60 L72 60 L72 114 Z M78 114 L78 44 L84 44 L84 32 L88 20 L92 32 L92 44 L98 44 L98 114 Z M104 114 L104 54 L122 64 L122 114 Z M128 114 L128 72 L146 72 L146 114 Z"
            className="tlm-sceneFill"
          />
          {/* Subtle yellow cab pill */}
          <rect x="64" y="103" width="16" height="6" rx="3" className="tlm-sceneAccent" opacity="0.55" />
          <circle cx="118" cy="32" r="2" className="tlm-sceneAccent" opacity="0.4" />
          <circle cx="58" cy="38" r="1.6" className="tlm-sceneAccent" opacity="0.32" />
        </svg>
      );
  }
}

export function TravelLanguageMenu({
  defaultLanguage = "ja",
  language: controlledLanguage,
  onLanguageChange,
  showQuickChips = true,
  autoCycle = false,
  cycleInterval = 2600,
  className,
}: TravelLanguageMenuProps) {
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [internalLang, setInternalLang] = useState<LanguageCode>(defaultLanguage);
  const [previewLang, setPreviewLang] = useState<LanguageCode | null>(null);
  const [menuOpen, setMenuOpen] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [localTheme, setLocalTheme] = useState<"light" | "dark" | null>(null);
  const [columns, setColumns] = useState<"2" | "3">("2");
  const [scenePulse, setScenePulse] = useState(0);

  const activeCode = previewLang ?? controlledLanguage ?? internalLang;
  const locale = LOCALES.find((item) => item.code === activeCode) ?? LOCALES[0];

  // Auto-cycle for silent looping thumbnail previews
  useEffect(() => {
    if (!autoCycle) return undefined;
    const id = window.setInterval(() => {
      setInternalLang((prev) => {
        const idx = LOCALES.findIndex((item) => item.code === prev);
        return LOCALES[(idx + 1) % LOCALES.length].code;
      });
      setScenePulse((n) => n + 1);
    }, Math.max(1400, cycleInterval));
    return () => window.clearInterval(id);
  }, [autoCycle, cycleInterval]);

  // Close language popover when clicking outside
  useEffect(() => {
    if (!pickerOpen) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setPickerOpen(false);
        setPreviewLang(null);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPickerOpen(false);
        setPreviewLang(null);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [pickerOpen]);

  const selectLanguage = (code: LanguageCode) => {
    setPreviewLang(null);
    if (controlledLanguage === undefined) {
      setInternalLang(code);
    }
    onLanguageChange?.(code);
    setScenePulse((n) => n + 1);
    setPickerOpen(false);
  };

  const resolvedThemeAttr = localTheme ?? undefined;

  return (
    <div
      ref={rootRef}
      className={["tlm-root", className].filter(Boolean).join(" ")}
      data-local-theme={resolvedThemeAttr}
      style={{ "--tlm-accent": locale.accent } as CSSProperties}
    >
      <style href="ui-travel-language-menu" precedence="default">
        {css}
      </style>

      {/* Top minimal navigation cluster */}
      <div className="tlm-topbar">
        <button type="button" className="tlm-topbar__link">
          <BlurMorphText text={locale.pricing} delay={0} />
        </button>
        <button type="button" className="tlm-topbar__cta">
          <BlurMorphText text={locale.login} delay={25} />
        </button>
        <button
          type="button"
          className="tlm-topbar__burger"
          aria-expanded={menuOpen}
          aria-controls={`${uid}-menu`}
          aria-label="Toggle settings menu"
          onClick={() => {
            setMenuOpen((v) => !v);
            setPickerOpen(false);
          }}
        >
          <span />
          <span />
        </button>
      </div>

      {/* Floating settings popover card */}
      <div
        id={`${uid}-menu`}
        className="tlm-card"
        data-open={menuOpen ? "" : undefined}
      >
        {/* Atmospheric regional watermark tucked into lower-right whitespace */}
        <div key={`${locale.code}-${scenePulse}`} className="tlm-scene" aria-hidden="true">
          <CountryWatermark code={locale.code} />
        </div>

        <div className="tlm-navList">
          <button type="button" className="tlm-navItem">
            <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="10" cy="10" r="7.2" />
              <path d="M10 6.5L11.2 8.8L13.5 10L11.2 11.2L10 13.5L8.8 11.2L6.5 10L8.8 8.8Z" strokeLinejoin="round" />
            </svg>
            <BlurMorphText text={locale.mcp} delay={20} />
          </button>

          <button type="button" className="tlm-navItem">
            <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h9A1.5 1.5 0 0 1 16 5.5v6A1.5 1.5 0 0 1 14.5 13H8l-3.5 3v-3H5.5A1.5 1.5 0 0 1 4 11.5z" strokeLinejoin="round" />
            </svg>
            <BlurMorphText text={locale.feedback} delay={45} />
          </button>

          <button type="button" className="tlm-navItem">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.65">
              <path d="M4.5 4.5l11 11M15.5 4.5l-11 11" strokeLinecap="round" />
            </svg>
            <BlurMorphText text={locale.follow} delay={70} />
          </button>
        </div>

        <div className="tlm-divider" role="separator" />

        {/* Theme / Columns / Language rows */}
        <div className="tlm-controls">
          <div className="tlm-row">
            <span className="tlm-row__label">
              <BlurMorphText text={locale.theme} delay={85} />
            </span>
            <div className="tlm-seg" data-pos={localTheme === "dark" ? "1" : "0"} role="group" aria-label="Theme">
              <span className="tlm-seg__thumb" aria-hidden="true" />
              <button
                type="button"
                className="tlm-seg__btn"
                aria-label="Light mode"
                aria-pressed={localTheme !== "dark"}
                onClick={() => setLocalTheme("light")}
              >
                <svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <circle cx="9" cy="9" r="3.2" />
                  <path d="M9 2.2v1.6M9 14.2v1.6M2.2 9h1.6M14.2 9h1.6M4.2 4.2l1.1 1.1M12.7 12.7l1.1 1.1M13.8 4.2l-1.1 1.1M5.3 12.7l-1.1 1.1" strokeLinecap="round" />
                </svg>
              </button>
              <button
                type="button"
                className="tlm-seg__btn"
                aria-label="Dark mode"
                aria-pressed={localTheme === "dark"}
                onClick={() => setLocalTheme("dark")}
              >
                <svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M13.6 11.2A5.5 5.5 0 0 1 6.8 4.4a5.5 5.5 0 1 0 6.8 6.8Z" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>

          <div className="tlm-row">
            <span className="tlm-row__label">
              <BlurMorphText text={locale.columns} delay={105} />
            </span>
            <div className="tlm-seg" data-pos={columns === "3" ? "1" : "0"} role="group" aria-label="Columns">
              <span className="tlm-seg__thumb" aria-hidden="true" />
              <button
                type="button"
                className="tlm-seg__btn"
                aria-label="2 columns"
                aria-pressed={columns === "2"}
                onClick={() => setColumns("2")}
              >
                <span className="tlm-bars">||</span>
              </button>
              <button
                type="button"
                className="tlm-seg__btn"
                aria-label="3 columns"
                aria-pressed={columns === "3"}
                onClick={() => setColumns("3")}
              >
                <span className="tlm-bars">|||</span>
              </button>
            </div>
          </div>

          <div className="tlm-row tlm-row--lang">
            <span className="tlm-row__label">
              <BlurMorphText text={locale.language} delay={125} />
            </span>

            <div className="tlm-langWrap">
              <button
                type="button"
                className="tlm-langTrigger"
                aria-haspopup="listbox"
                aria-expanded={pickerOpen}
                onClick={() => setPickerOpen((v) => !v)}
              >
                <BlurMorphText text={locale.nativeName} delay={40} />
                <svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="9" cy="9" r="6.6" />
                  <ellipse cx="9" cy="9" rx="3" ry="6.6" />
                  <path d="M2.6 9h12.8" />
                </svg>
              </button>

              {pickerOpen && (
                <div className="tlm-langPopover" role="listbox" aria-label="Select language">
                  {LOCALES.map((item) => {
                    const selected = (controlledLanguage ?? internalLang) === item.code;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        className="tlm-langOption"
                        data-selected={selected ? "" : undefined}
                        onPointerEnter={() => setPreviewLang(item.code)}
                        onPointerLeave={() => setPreviewLang(null)}
                        onClick={() => selectLanguage(item.code)}
                      >
                        <span>{item.nativeName}</span>
                        <small>{item.regionLabel}</small>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quick one-tap trip pills below the menu */}
      {showQuickChips && (
        <div className="tlm-chips" role="group" aria-label="Quick language switch">
          {LOCALES.map((item) => {
            const active = activeCode === item.code;
            return (
              <button
                key={item.code}
                type="button"
                className="tlm-chip"
                data-active={active ? "" : undefined}
                onClick={() => selectLanguage(item.code)}
              >
                {item.nativeName}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const css = /* css */ `
.tlm-root {
  --tlm-surface: #ffffff;
  --tlm-track: #f1f2f4;
  --tlm-thumb: #ffffff;
  --tlm-ink: #141519;
  --tlm-muted: #717682;
  --tlm-line: rgba(15, 23, 42, 0.07);
  --tlm-hover: rgba(15, 23, 42, 0.045);
  --tlm-cta-bg: #141519;
  --tlm-cta-ink: #ffffff;
  --tlm-scene-fill: rgba(100, 116, 139, 0.13);
  --tlm-scene-cap: rgba(255, 255, 255, 0.85);
  --tlm-shadow:
    0 2px 6px rgba(15, 23, 42, 0.04),
    0 22px 48px -12px rgba(15, 23, 42, 0.13),
    inset 0 0 0 1px rgba(15, 23, 42, 0.06);
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans", sans-serif;
  color: var(--tlm-ink);
  -webkit-font-smoothing: antialiased;
  user-select: none;
}

:where(.dark, [data-theme="dark"]) .tlm-root:not([data-local-theme="light"]),
.tlm-root[data-local-theme="dark"] {
  --tlm-surface: #18191e;
  --tlm-track: #262830;
  --tlm-thumb: #383b46;
  --tlm-ink: #f4f5f8;
  --tlm-muted: #989fab;
  --tlm-line: rgba(255, 255, 255, 0.08);
  --tlm-hover: rgba(255, 255, 255, 0.06);
  --tlm-cta-bg: #f4f5f8;
  --tlm-cta-ink: #141519;
  --tlm-scene-fill: rgba(203, 213, 225, 0.11);
  --tlm-scene-cap: rgba(248, 250, 252, 0.35);
  --tlm-shadow:
    0 4px 12px rgba(0, 0, 0, 0.3),
    0 24px 52px -12px rgba(0, 0, 0, 0.55),
    inset 0 0 0 1px rgba(255, 255, 255, 0.09);
}

.tlm-root *,
.tlm-root *::before,
.tlm-root *::after {
  box-sizing: border-box;
}

/* Top header controls */
.tlm-topbar {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  width: 286px;
  padding: 0 4px;
}

.tlm-topbar__link {
  border: 0;
  background: transparent;
  color: var(--tlm-ink);
  font-size: 14px;
  font-weight: 550;
  padding: 7px 10px;
  border-radius: 999px;
  cursor: pointer;
  transition: background-color 160ms ease;
}
.tlm-topbar__link:hover {
  background: var(--tlm-hover);
}

.tlm-topbar__cta {
  border: 0;
  background: var(--tlm-cta-bg);
  color: var(--tlm-cta-ink);
  font-size: 13.5px;
  font-weight: 600;
  min-height: 36px;
  padding: 7px 16px;
  border-radius: 999px;
  cursor: pointer;
  transition: transform 160ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease;
}
.tlm-topbar__cta:active {
  transform: scale(0.96);
}

.tlm-topbar__burger {
  width: 36px;
  height: 36px;
  border-radius: 999px;
  border: 0;
  background: var(--tlm-track);
  color: var(--tlm-ink);
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  cursor: pointer;
  transition: background-color 160ms ease, transform 160ms ease;
}
.tlm-topbar__burger:hover {
  opacity: 0.88;
}
.tlm-topbar__burger span {
  width: 13px;
  height: 1.7px;
  border-radius: 2px;
  background: currentColor;
}

/* Floating popover menu card */
.tlm-card {
  position: relative;
  width: 286px;
  border-radius: 24px;
  background: var(--tlm-surface);
  box-shadow: var(--tlm-shadow);
  padding: 12px;
  overflow: visible;
  transform-origin: top right;
  opacity: 0;
  transform: translateY(-6px) scale(0.96);
  pointer-events: none;
  transition:
    opacity 220ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
    background-color 220ms ease,
    box-shadow 220ms ease;
}
.tlm-card[data-open] {
  opacity: 1;
  transform: translateY(0) scale(1);
  pointer-events: auto;
}

/* Regional silhouette watermark inside card whitespace */
.tlm-scene {
  position: absolute;
  right: 8px;
  bottom: 8px;
  width: 176px;
  height: 120px;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;
  border-radius: 0 0 18px 0;
  animation: tlm-scene-rise 460ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
.tlm-sceneSvg {
  width: 100%;
  height: 100%;
  display: block;
}
.tlm-sceneFill {
  fill: var(--tlm-scene-fill);
}
.tlm-sceneCap {
  fill: var(--tlm-scene-cap);
}
.tlm-sceneAccent {
  fill: var(--tlm-accent, #f472b6);
}
.tlm-sceneStroke {
  stroke: var(--tlm-scene-fill);
}
.tlm-petal {
  fill: var(--tlm-accent, #f472b6);
  opacity: 0.42;
}
.tlm-petal--1 {
  animation: tlm-drift 3.4s ease-in-out infinite;
}
.tlm-petal--2 {
  animation: tlm-drift 4.1s ease-in-out 0.4s infinite;
}
.tlm-petal--3 {
  animation: tlm-drift 3.7s ease-in-out 0.8s infinite;
}
.tlm-gull--1 {
  animation: tlm-glide 3.2s ease-in-out infinite;
}
.tlm-gull--2 {
  animation: tlm-glide 3.8s ease-in-out 0.5s infinite;
}

@keyframes tlm-scene-rise {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.97);
    filter: blur(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: blur(0);
  }
}

@keyframes tlm-drift {
  0%, 100% { transform: translate(0, 0) rotate(-14deg); }
  50% { transform: translate(-5px, 6px) rotate(12deg); }
}

@keyframes tlm-glide {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}

/* Menu items */
.tlm-navList {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.tlm-navItem {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 9px 10px;
  border: 0;
  border-radius: 13px;
  background: transparent;
  color: var(--tlm-ink);
  font-size: 14.5px;
  font-weight: 530;
  text-align: left;
  cursor: pointer;
  transition: background-color 140ms ease;
}
.tlm-navItem:hover {
  background: var(--tlm-hover);
}
.tlm-navItem svg {
  flex: none;
  color: var(--tlm-muted);
  transition: color 160ms ease, transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
.tlm-navItem:hover svg {
  color: var(--tlm-ink);
  transform: scale(1.08);
}

.tlm-divider {
  position: relative;
  z-index: 1;
  height: 1px;
  margin: 8px 10px;
  background: var(--tlm-line);
}

/* Bottom control rows */
.tlm-controls {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 2px 6px 4px 10px;
}

.tlm-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 34px;
}

.tlm-row__label {
  font-size: 14px;
  font-weight: 500;
  color: var(--tlm-muted);
}

/* Raised sliding pill switch */
.tlm-seg {
  position: relative;
  display: inline-grid;
  grid-template-columns: 1fr 1fr;
  width: 76px;
  height: 32px;
  padding: 3px;
  border-radius: 999px;
  background: var(--tlm-track);
}
.tlm-seg__thumb {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 34px;
  height: 26px;
  border-radius: 999px;
  background: var(--tlm-thumb);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1), 0 0 0 0.5px rgba(0, 0, 0, 0.04);
  transition: transform 260ms cubic-bezier(0.34, 1.35, 0.64, 1);
}
.tlm-seg[data-pos="1"] .tlm-seg__thumb {
  transform: translateX(36px);
}
.tlm-seg__btn {
  position: relative;
  z-index: 1;
  border: 0;
  background: transparent;
  color: var(--tlm-muted);
  display: grid;
  place-items: center;
  padding: 0;
  cursor: pointer;
  transition: color 160ms ease;
}
.tlm-seg__btn[aria-pressed="true"] {
  color: var(--tlm-ink);
}
.tlm-bars {
  font-size: 11px;
  font-weight: 750;
  letter-spacing: 0.6px;
  line-height: 1;
}

/* Language trigger & floating picker */
.tlm-langWrap {
  position: relative;
}

.tlm-langTrigger {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 33px;
  padding: 0 12px;
  border-radius: 999px;
  border: 0;
  background: var(--tlm-track);
  color: var(--tlm-ink);
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 150ms ease, filter 150ms ease;
}
.tlm-langTrigger:hover {
  filter: brightness(0.97);
}
.tlm-langTrigger:active {
  transform: scale(0.97);
}

.tlm-langPopover {
  position: absolute;
  right: 0;
  bottom: calc(100% + 8px);
  z-index: 20;
  width: 176px;
  padding: 6px;
  border-radius: 16px;
  background: var(--tlm-surface);
  box-shadow: var(--tlm-shadow);
  display: flex;
  flex-direction: column;
  gap: 2px;
  animation: tlm-pop-in 180ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes tlm-pop-in {
  from {
    opacity: 0;
    transform: translateY(6px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.tlm-langOption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--tlm-ink);
  font-size: 13px;
  font-weight: 550;
  cursor: pointer;
  text-align: left;
}
.tlm-langOption:hover,
.tlm-langOption[data-selected] {
  background: var(--tlm-track);
}
.tlm-langOption small {
  font-size: 11px;
  font-weight: 450;
  color: var(--tlm-muted);
}

/* 240ms Gaussian blur cross-fade text */
.tlm-morph {
  position: relative;
  display: inline-grid;
  align-items: center;
}
.tlm-morph > span {
  grid-area: 1 / 1;
  white-space: nowrap;
}
.tlm-morph__in {
  animation: tlm-blur-in 260ms cubic-bezier(0.22, 1, 0.36, 1) var(--tlm-delay, 0ms) both;
}
.tlm-morph__out {
  pointer-events: none;
  animation: tlm-blur-out 220ms cubic-bezier(0.22, 1, 0.36, 1) var(--tlm-delay, 0ms) both;
}

@keyframes tlm-blur-in {
  from {
    opacity: 0;
    filter: blur(5px);
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    filter: blur(0);
    transform: translateY(0);
  }
}

@keyframes tlm-blur-out {
  from {
    opacity: 1;
    filter: blur(0);
    transform: translateY(0);
  }
  to {
    opacity: 0;
    filter: blur(5px);
    transform: translateY(-4px);
  }
}

/* Quick language chips below card */
.tlm-chips {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  max-width: 340px;
}

.tlm-chip {
  height: 30px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--tlm-line);
  background: var(--tlm-surface);
  color: var(--tlm-muted);
  font-size: 12.5px;
  font-weight: 560;
  cursor: pointer;
  transition: background-color 160ms ease, color 160ms ease, border-color 160ms ease, transform 140ms ease;
}
.tlm-chip:hover {
  color: var(--tlm-ink);
}
.tlm-chip[data-active] {
  background: var(--tlm-cta-bg);
  border-color: var(--tlm-cta-bg);
  color: var(--tlm-cta-ink);
}

@media (prefers-reduced-motion: reduce) {
  .tlm-morph__in,
  .tlm-morph__out,
  .tlm-scene,
  .tlm-petal--1,
  .tlm-petal--2,
  .tlm-petal--3,
  .tlm-gull--1,
  .tlm-gull--2 {
    animation: none !important;
  }
  .tlm-seg__thumb,
  .tlm-card {
    transition: none !important;
  }
}
`;

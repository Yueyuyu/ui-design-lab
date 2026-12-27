import { useEffect, useRef, useState } from "react";
import { ChatText, Columns, Equals, Globe, Moon, Sparkle, Sun, X } from "@phosphor-icons/react";
import "./demo.css";

const LOCALES = [
  {
    id: "en",
    label: "English",
    destination: "London · Minimal",
    pricing: "Pricing",
    login: "Log in",
    mcp: "MCP",
    feedback: "Feedback",
    follow: "Follow on X",
    theme: "Theme",
    columns: "Columns",
    language: "Language"
  },
  {
    id: "tr",
    label: "Türkçe",
    destination: "Cappadocia & Istanbul",
    pricing: "Fiyatlar",
    login: "Giriş",
    mcp: "MCP",
    feedback: "Geri bildirim",
    follow: "X'te takip et",
    theme: "Tema",
    columns: "Sütunlar",
    language: "Dil"
  },
  {
    id: "ja",
    label: "日本語",
    destination: "Mt. Fuji & Sakura",
    pricing: "料金",
    login: "ログイン",
    mcp: "MCP",
    feedback: "フィードバック",
    follow: "X をフォロー",
    theme: "テーマ",
    columns: "カラム",
    language: "言語"
  },
  {
    id: "zh",
    label: "中文",
    destination: "江南云岫 · 亭台",
    pricing: "定价",
    login: "登录",
    mcp: "MCP",
    feedback: "反馈建议",
    follow: "关注动态",
    theme: "主题",
    columns: "栏数",
    language: "语言"
  }
];

function DestinationArtwork({ localeId }) {
  if (localeId === "tr") {
    return (
      <svg viewBox="0 0 220 150" className="tls-scenery" aria-hidden="true">
        <circle cx="158" cy="36" r="14" fill="currentColor" opacity="0.5" />
        <path d="M150 48 L166 48 L162 56 L154 56 Z" fill="currentColor" opacity="0.6" />
        <circle cx="192" cy="54" r="9" fill="currentColor" opacity="0.38" />
        <path d="M187 62 L197 62 L195 67 L189 67 Z" fill="currentColor" opacity="0.45" />
        <path d="M108 142 L108 78 L112 62 L116 78 L116 142 Z" fill="currentColor" opacity="0.55" />
        <path d="M196 142 L196 86 L199 72 L202 86 L202 142 Z" fill="currentColor" opacity="0.5" />
        <path d="M122 142 C122 106, 188 106, 188 142 Z" fill="currentColor" opacity="0.65" />
        <path d="M138 142 C138 120, 172 120, 172 142 Z" fill="currentColor" opacity="0.4" />
      </svg>
    );
  }
  if (localeId === "ja") {
    return (
      <svg viewBox="0 0 220 150" className="tls-scenery" aria-hidden="true">
        <path d="M84 144 L138 68 L156 68 L210 144 Z" fill="currentColor" opacity="0.55" />
        <path d="M138 68 L156 68 L166 84 L154 79 L147 86 L139 78 L128 84 Z" fill="#ffffff" opacity="0.7" />
        <path d="M168 144 L168 118 L184 118 L184 144 M160 118 L192 118 L186 111 L166 111 Z M163 108 L189 108 L184 102 L168 102 Z" fill="currentColor" opacity="0.58" />
        <ellipse className="tls-petal tls-petal--1" cx="118" cy="42" rx="4.5" ry="2.4" fill="#f472b6" opacity="0.7" />
        <ellipse className="tls-petal tls-petal--2" cx="176" cy="36" rx="4" ry="2.2" fill="#f472b6" opacity="0.6" />
        <ellipse className="tls-petal tls-petal--3" cx="146" cy="24" rx="3.5" ry="2" fill="#f472b6" opacity="0.55" />
      </svg>
    );
  }
  if (localeId === "zh") {
    return (
      <svg viewBox="0 0 220 150" className="tls-scenery" aria-hidden="true">
        <path d="M74 144 Q124 94 172 126 T220 116 L220 144 Z" fill="currentColor" opacity="0.34" />
        <path d="M114 96 Q152 80 190 96 Q178 96 172 103 L132 103 Q126 96 114 96 Z" fill="currentColor" opacity="0.65" />
        <rect x="136" y="103" width="5" height="32" fill="currentColor" opacity="0.55" />
        <rect x="163" y="103" width="5" height="32" fill="currentColor" opacity="0.55" />
        <path d="M126 135 L178 135 L182 144 L122 144 Z" fill="currentColor" opacity="0.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 220 150" className="tls-scenery" aria-hidden="true">
      <rect x="168" y="42" width="16" height="102" rx="2" fill="currentColor" opacity="0.36" />
      <path d="M168 42 L176 22 L184 42 Z" fill="currentColor" opacity="0.45" />
      <circle cx="176" cy="60" r="5" fill="#ffffff" opacity="0.65" />
      <path d="M92 144 Q130 110 168 144" fill="none" stroke="currentColor" strokeWidth="4" opacity="0.35" />
    </svg>
  );
}

export default function TravelLanguageSwitcherDemo({ autoPlay = false, onInteract } = {}) {
  const [localeIndex, setLocaleIndex] = useState(0);
  const [transitioning, setTransitioning] = useState(false);
  const [theme, setTheme] = useState("light");
  const [columns, setColumns] = useState(3);
  const [menuOpen, setMenuOpen] = useState(true);
  const timerRef = useRef(null);
  const localeIndexRef = useRef(0);

  useEffect(() => {
    localeIndexRef.current = localeIndex;
  }, [localeIndex]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const switchLocale = (targetIndex) => {
    if (targetIndex === localeIndexRef.current) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) {
      setLocaleIndex(targetIndex);
      return;
    }
    window.clearTimeout(timerRef.current);
    setTransitioning(true);
    timerRef.current = window.setTimeout(() => {
      setLocaleIndex(targetIndex);
      setTransitioning(false);
    }, 125);
  };

  useEffect(() => {
    if (!autoPlay) return undefined;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) return undefined;

    const interval = window.setInterval(() => {
      const next = (localeIndexRef.current + 1) % LOCALES.length;
      switchLocale(next);
      if (next === 2) setColumns(2);
      if (next === 0) setColumns(3);
    }, 2150);

    return () => window.clearInterval(interval);
  }, [autoPlay]);

  const locale = LOCALES[localeIndex];

  return (
    <div
      data-recipe-demo="travel-language-switcher"
      className="tls-stage"
      data-theme={theme}
      onPointerDownCapture={() => onInteract?.()}
    >
      <div className="tls-canvas">
        <div className="tls-nav">
          <span className={`tls-nav__link tls-morph ${transitioning ? "is-blur" : ""}`}>{locale.pricing}</span>
          <span className={`tls-nav__login tls-morph ${transitioning ? "is-blur" : ""}`}>{locale.login}</span>
          <button
            type="button"
            className="tls-nav__toggle"
            aria-label={menuOpen ? "收起悬浮菜单" : "展开悬浮菜单"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((value) => !value)}
          >
            {menuOpen ? <Equals size={16} weight="bold" aria-hidden="true" /> : <X size={16} weight="bold" aria-hidden="true" />}
          </button>
        </div>

        {menuOpen && (
          <div className="tls-popover" role="region" aria-label="语言与偏好悬浮菜单">
            <div className={`tls-artwork ${transitioning ? "is-blur" : ""}`} key={locale.id}>
              <DestinationArtwork localeId={locale.id} />
            </div>

            <ul className={`tls-links tls-morph ${transitioning ? "is-blur" : ""}`}>
              <li>
                <Sparkle size={16} aria-hidden="true" />
                <span>{locale.mcp}</span>
              </li>
              <li>
                <ChatText size={16} aria-hidden="true" />
                <span>{locale.feedback}</span>
              </li>
              <li>
                <Columns size={16} aria-hidden="true" />
                <span>{locale.follow}</span>
              </li>
            </ul>

            <hr className="tls-divider" />

            <div className="tls-controls">
              <div className="tls-control-row">
                <span className={`tls-morph ${transitioning ? "is-blur" : ""}`}>{locale.theme}</span>
                <div className="tls-seg" data-pos={theme === "dark" ? "1" : "0"} role="group" aria-label="切换主题">
                  <span className="tls-seg__thumb" aria-hidden="true" />
                  <button type="button" aria-label="浅色主题" aria-pressed={theme === "light"} onClick={() => setTheme("light")}>
                    <Sun size={14} weight="bold" aria-hidden="true" />
                  </button>
                  <button type="button" aria-label="深色主题" aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}>
                    <Moon size={14} weight="bold" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="tls-control-row">
                <span className={`tls-morph ${transitioning ? "is-blur" : ""}`}>{locale.columns}</span>
                <div className="tls-seg" data-pos={columns === 3 ? "1" : "0"} role="group" aria-label="切换列数">
                  <span className="tls-seg__thumb" aria-hidden="true" />
                  <button type="button" aria-label="两列布局" aria-pressed={columns === 2} onClick={() => setColumns(2)}>
                    II
                  </button>
                  <button type="button" aria-label="三列布局" aria-pressed={columns === 3} onClick={() => setColumns(3)}>
                    III
                  </button>
                </div>
              </div>

              <div className="tls-control-row">
                <span className={`tls-morph ${transitioning ? "is-blur" : ""}`}>{locale.language}</span>
                <button
                  type="button"
                  className="tls-lang-pill"
                  onClick={() => switchLocale((localeIndex + 1) % LOCALES.length)}
                >
                  <span className={`tls-morph ${transitioning ? "is-blur" : ""}`}>{locale.label}</span>
                  <Globe size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="tls-quick-strip" role="group" aria-label="快速直达目的地语言">
          {LOCALES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className={idx === localeIndex ? "is-active" : ""}
              onClick={() => switchLocale(idx)}
            >
              {item.label}
            </button>
          ))}
          <small>{locale.destination} · {columns} cols</small>
        </div>
      </div>
    </div>
  );
}

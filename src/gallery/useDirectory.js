import { useLayoutEffect, useState } from "react";

// 只在当前历史记录中保存浏览位置。重新从导航进入时从完整列表开始。
export function useDirectory(name, defaults, active = true) {
  const [filters, setFilters] = useState(() => {
    const saved = window.history.state?.directory;
    return saved?.name === name ? { ...defaults, ...saved.filters } : defaults;
  });

  useLayoutEffect(() => {
    if (!active) return;
    const saved = window.history.state?.directory;
    const hash = window.location.hash;
    const frame = requestAnimationFrame(() => {
      if (saved?.name === name && saved.top && window.location.hash === hash) {
        window.scrollTo({ top: saved.top, behavior: "instant" });
      }
    });
    const remember = event => {
      if (event.type === "keydown" && !["Enter", " "].includes(event.key)) return;
      if (window.location.hash !== hash) return;
      const directory = { name, filters, top: window.scrollY };
      window.history.replaceState({ ...window.history.state, directory }, "");
    };
    document.addEventListener("click", remember, true);
    document.addEventListener("keydown", remember, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("click", remember, true);
      document.removeEventListener("keydown", remember, true);
    };
  }, [name, active, filters]);
  return [filters, (patch) => {
    const next = { ...filters, ...patch };
    window.history.replaceState({ ...window.history.state, directory: { name, filters: next, top: 0 } }, "");
    setFilters(next);
  }];
}

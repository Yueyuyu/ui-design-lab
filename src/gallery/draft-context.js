import { createContext, useContext } from "react";

// 与按需加载的面板和预览组件分开，避免热更新时重新创建上下文。
export const DraftContext = createContext(null);
export const useDesignDraft = () => useContext(DraftContext);

import { createContext, useContext, useEffect, useState } from "react";
import { getLanguageById, getTermById } from "../registry/glossary.js";

const storageKey = "ui-lab.design-draft.v1";
const DraftContext = createContext(null);
export const emptyWords = { goal: "", termIds: [], languageId: null };

function readDraft() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved) return emptyWords;
    return {
      goal: typeof saved.goal === "string" ? saved.goal : "",
      termIds: Array.isArray(saved.termIds) ? [...new Set(saved.termIds.filter(getTermById))] : [],
      languageId: getLanguageById(saved.languageId)?.id ?? null
    };
  } catch {
    return emptyWords;
  }
}

export function DesignDraftProvider({ children }) {
  const [draft, setDraft] = useState(readDraft);
  const [saved, setSaved] = useState(true);
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(draft));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, [draft]);
  const update = (changes) => setDraft(previous => ({ ...previous, ...changes }));
  return <DraftContext.Provider value={{ draft, update, saved }}>{children}</DraftContext.Provider>;
}

export const useDesignDraft = () => useContext(DraftContext);

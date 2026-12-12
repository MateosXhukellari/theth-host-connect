import { useCallback, useEffect, useState } from "react";

import { touristLangSchema, type TouristLang } from "@/lib/pickup";

const STORAGE_KEY = "mikpritesi-tourist-lang";

/** The tourist's language, remembered in this browser. English until the saved choice is read. */
export function useTouristLang(): [TouristLang, (lang: TouristLang) => void] {
  const [lang, setLang] = useState<TouristLang>("en");

  useEffect(() => {
    try {
      const saved = touristLangSchema.safeParse(window.localStorage.getItem(STORAGE_KEY));
      if (saved.success) setLang(saved.data);
    } catch {
      // Storage can be blocked (private mode); the picker still works for this visit.
    }
  }, []);

  const choose = useCallback((next: TouristLang) => {
    setLang(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not remembered, but still applied.
    }
  }, []);

  return [lang, choose];
}

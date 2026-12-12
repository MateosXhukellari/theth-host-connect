import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "mikpritesi-host-guesthouse";

/** The host's chosen guesthouse (null = all), remembered in this browser. */
export function useHostFilter(
  guesthouseIds: readonly string[],
): [string | null, (id: string | null) => void] {
  const [selected, setSelected] = useState<string | null>(null);
  const known = guesthouseIds.join("|");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved !== null && known.split("|").includes(saved)) setSelected(saved);
    } catch {
      // Storage can be blocked (private mode); the filter still works for this visit.
    }
  }, [known]);

  const choose = useCallback((id: string | null) => {
    setSelected(id);
    try {
      if (id === null) window.localStorage.removeItem(STORAGE_KEY);
      else window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Not remembered, but still applied.
    }
  }, []);

  return [selected, choose];
}

import { useEffect, useRef, useState } from "react";

const NONE: ReadonlySet<string> = new Set();

/** Highlight for something that just landed: a still outline, plus a soft pulse if motion is fine. */
export const ARRIVAL_CLASS =
  "outline-3 outline-offset-2 outline-primary motion-safe:animate-arrival";

/**
 * Returns the keys that appeared after the first render, for a couple of seconds each.
 * Whatever is on screen when the page opens is never highlighted.
 */
export function useArrivals(keys: readonly string[], ms = 2600): ReadonlySet<string> {
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<ReadonlySet<string>>(NONE);
  const joined = keys.join("|");

  useEffect(() => {
    const current = joined === "" ? [] : joined.split("|");
    const known = seen.current;
    if (known === null) {
      seen.current = new Set(current);
      return;
    }
    const added = current.filter((key) => !known.has(key));
    for (const key of added) known.add(key);
    if (added.length > 0) setFresh(new Set(added));
  }, [joined]);

  useEffect(() => {
    if (fresh.size === 0) return;
    const timer = window.setTimeout(() => setFresh(NONE), ms);
    return () => window.clearTimeout(timer);
  }, [fresh, ms]);

  return fresh;
}

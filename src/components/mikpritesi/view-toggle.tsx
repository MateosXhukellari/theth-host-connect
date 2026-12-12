import { Link } from "@tanstack/react-router";
import { Backpack, Home } from "lucide-react";

import type { AppView } from "@/lib/pickup";
import { cn } from "@/lib/utils";

const tab =
  "flex min-h-12 items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-ring";

/** In demo mode the wide layout shows both sides, so the toggle is only needed on narrow screens. */
export function ViewToggle({ view }: { view: AppView }) {
  const tourist = view !== "host";
  return (
    <nav
      aria-label="Switch view"
      className={cn(
        "sticky top-[3.75rem] z-20 border-b border-border/60 bg-background/80 backdrop-blur-xl backdrop-saturate-150",
        view === "demo" && "min-[1200px]:hidden",
      )}
    >
      <div className="mx-auto max-w-xl px-4 py-2.5">
        <div className="grid grid-cols-2 gap-1 rounded-full bg-secondary p-1 shadow-inner">
          <Link
            from="/"
            to="/"
            search={(prev) => ({ ...prev, view: "tourist" })}
            aria-current={tourist ? "page" : undefined}
            className={cn(
              tab,
              tourist
                ? "bg-primary text-primary-foreground shadow-md"
                : "text-secondary-foreground hover:bg-accent/60",
            )}
          >
            <Backpack className="size-4" aria-hidden="true" />
            Tourist view
          </Link>
          <Link
            from="/"
            to="/"
            search={(prev) => ({ ...prev, view: "host" })}
            aria-current={view === "host" ? "page" : undefined}
            className={cn(
              tab,
              view === "host"
                ? "bg-primary text-primary-foreground shadow-md"
                : "text-secondary-foreground hover:bg-accent/60",
            )}
          >
            <Home className="size-4" aria-hidden="true" />
            Host view
          </Link>
        </div>
      </div>
    </nav>
  );
}

import { Link } from "@tanstack/react-router";
import { Backpack, Home } from "lucide-react";

import { cn } from "@/lib/utils";

const tab =
  "flex min-h-12 items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring";

export function ViewToggle({ view }: { view: "tourist" | "host" }) {
  return (
    <nav
      aria-label="Switch view"
      className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur-sm"
    >
      <div className="mx-auto max-w-xl px-4 py-2">
        <div className="grid grid-cols-2 gap-1 rounded-full bg-secondary p-1">
          <Link
            from="/"
            to="/"
            search={(prev) => ({ ...prev, view: "tourist" })}
            aria-current={view === "tourist" ? "page" : undefined}
            className={cn(
              tab,
              view === "tourist"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-secondary-foreground hover:bg-accent",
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
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-secondary-foreground hover:bg-accent",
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

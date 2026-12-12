import { Link, useLocation, useSearch } from "@tanstack/react-router";
import { Columns2 } from "lucide-react";

import { cn } from "@/lib/utils";

import { BrandMark } from "./brand";
import { ResetDemo } from "./reset-demo";

/** Whether the side-by-side demo is open, and the request to carry along when toggling it. */
function useDemoMode() {
  const onHome = useLocation({ select: (location) => location.pathname === "/" });
  const search = useSearch({ strict: false });
  return {
    active: onHome && search.view === "demo",
    request: onHome ? search.request : undefined,
  };
}

export function SiteHeader() {
  const demo = useDemoMode();
  return (
    <header className="border-b border-border bg-card">
      <div
        className={cn(
          "mx-auto flex max-w-xl items-center gap-3 px-4 py-3",
          demo.active && "min-[1200px]:max-w-[62rem]",
        )}
      >
        <Link
          to="/"
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-ring"
        >
          <BrandMark className="shrink-0" />
          <span className="min-w-0">
            <span className="block truncate font-display text-xl leading-tight font-semibold">
              Mikpritësi
            </span>
            <span className="block truncate text-sm text-muted-foreground">
              Your host gets you there
            </span>
          </span>
        </Link>
        <Link
          to="/"
          search={{
            view: demo.active ? "tourist" : "demo",
            ...(demo.request ? { request: demo.request } : {}),
          }}
          aria-current={demo.active ? "true" : undefined}
          className={cn(
            "hidden min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring min-[1200px]:inline-flex",
            demo.active
              ? "border-primary bg-primary text-primary-foreground hover:bg-primary-deep"
              : "border-border hover:bg-accent",
          )}
        >
          <Columns2 className="size-4" aria-hidden="true" />
          {demo.active ? "Exit demo mode" : "Demo mode"}
        </Link>
        <Link
          to="/about"
          className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border px-4 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
          activeProps={{ className: "bg-accent" }}
        >
          About / Pilot
        </Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-border bg-secondary">
      <div className="mx-auto max-w-xl space-y-3 px-4 py-8 text-sm">
        <p lang="sq" className="font-display text-base leading-snug text-foreground">
          Nuk po ndërtojmë një Uber për fshatin. Po e ndihmojmë mikpritësin ta presë mysafirin që në
          ndalesën e autobusit.
        </p>
        <p className="text-muted-foreground">
          Buildathon demo. Every guesthouse, person and price shown here is made-up demo data.{" "}
          <Link to="/about" className="font-medium text-primary underline underline-offset-4">
            About the pilot
          </Link>
        </p>
        <div className="text-muted-foreground">
          <ResetDemo variant="link" />
        </div>
      </div>
    </footer>
  );
}

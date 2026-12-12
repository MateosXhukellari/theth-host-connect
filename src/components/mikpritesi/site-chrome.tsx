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
    <header className="sticky top-0 z-30 border-b border-border/60 bg-card/80 backdrop-blur-xl backdrop-saturate-150">
      <div
        className={cn(
          "mx-auto flex max-w-xl items-center gap-3 px-4 py-3.5",
          demo.active && "min-[1200px]:max-w-[62rem]",
        )}
      >
        <Link
          to="/"
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-ring"
        >
          <BrandMark className="shrink-0" />
          <span className="min-w-0">
            <span className="block truncate font-display text-xl leading-tight font-semibold tracking-tight">
              Mikpritësi
            </span>
            <span className="block truncate text-[0.8rem] text-muted-foreground">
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
            "hidden min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium shadow-sm focus-visible:outline-2 focus-visible:outline-ring min-[1200px]:inline-flex",
            demo.active
              ? "border-primary bg-primary text-primary-foreground shadow-sm hover:bg-primary-deep"
              : "border-border hover:border-stone hover:bg-accent",
          )}
        >
          <Columns2 className="size-4" aria-hidden="true" />
          {demo.active ? "Exit demo mode" : "Demo mode"}
        </Link>
        <Link
          to="/about"
          className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border px-4 text-sm font-medium hover:border-stone hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
          activeProps={{ className: "bg-accent border-stone" }}
        >
          About
        </Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border bg-secondary">
      <div className="mx-auto max-w-xl px-4 py-10 text-sm">
        <div className="flex items-start gap-3">
          <BrandMark className="mt-0.5 size-8 shrink-0 opacity-70" />
          <p lang="sq" className="font-display text-base leading-snug text-foreground">
            Nuk po ndërtojmë një Uber për fshatin. Po e ndihmojmë mikpritësin ta presë mysafirin
            që në ndalesën e autobusit.
          </p>
        </div>
        <div className="mt-5 h-px bg-border" />
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground">
            Demo data only.{" "}
            <Link
              to="/about"
              className="font-medium text-primary underline underline-offset-4 hover:text-primary-deep"
            >
              About the pilot
            </Link>
          </p>
          <div className="text-muted-foreground">
            <ResetDemo variant="link" />
          </div>
        </div>
      </div>
    </footer>
  );
}

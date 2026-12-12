import { Link } from "@tanstack/react-router";

import { BrandMark } from "./brand";
import { ResetDemo } from "./reset-demo";

export function SiteHeader() {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto grid max-w-xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
        <Link
          to="/"
          className="flex min-w-0 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-ring"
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
          to="/about"
          className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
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

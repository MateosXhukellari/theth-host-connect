import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-10", className)} aria-hidden="true">
      <rect width="64" height="64" rx="14" className="fill-primary" />
      <path d="M8 46 24 20l9 13 6-8 17 21z" className="fill-primary-foreground" />
      <path
        d="M20 54c6-6 14-4 18-9"
        fill="none"
        strokeWidth="3.5"
        strokeLinecap="round"
        className="stroke-demo"
      />
      <circle cx="42" cy="43" r="3.5" className="fill-demo" />
    </svg>
  );
}

/** Every made-up guesthouse, person and price carries this badge. */
export function DemoBadge({ lang = "en", className }: { lang?: "en" | "sq"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full bg-demo px-2 py-0.5 text-[0.65rem] font-bold tracking-wider text-demo-foreground uppercase",
        className,
      )}
    >
      {lang === "sq" ? "Të dhëna demo" : "Demo data"}
    </span>
  );
}

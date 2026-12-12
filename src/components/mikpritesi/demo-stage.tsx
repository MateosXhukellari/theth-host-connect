import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * A phone-sized, independently scrollable frame on screens 1200px and wider. Below that the
 * frame styling disappears and the content sits in the page like the normal single view.
 */
function PhoneFrame({
  label,
  hint,
  wideOnly = false,
  children,
}: {
  label: string;
  hint: string;
  wideOnly?: boolean;
  children: ReactNode;
}) {
  return (
    <section aria-label={label} className={cn("min-w-0", wideOnly && "hidden min-[1200px]:block")}>
      <p className="mb-4 hidden text-center min-[1200px]:block">
        <span className="font-display text-xl font-semibold">{label}</span>
        <span className="ml-2 text-sm text-muted-foreground">{hint}</span>
      </p>
      <div className="min-[1200px]:relative min-[1200px]:mx-auto min-[1200px]:w-[26.5rem] min-[1200px]:overflow-hidden min-[1200px]:rounded-[2.75rem] min-[1200px]:border-[10px] min-[1200px]:border-foreground min-[1200px]:bg-background min-[1200px]:shadow-2xl">
        {/* Notch */}
        <div className="pointer-events-none absolute top-0 right-0 left-0 z-10 hidden justify-center min-[1200px]:flex">
          <div className="h-7 w-36 rounded-b-2xl bg-foreground" />
        </div>
        <div
          data-phone-frame=""
          className="min-[1200px]:h-[max(30rem,calc(100dvh-13rem))] min-[1200px]:overflow-y-auto min-[1200px]:overscroll-contain min-[1200px]:px-4 min-[1200px]:pt-10 min-[1200px]:pb-6"
        >
          {children}
        </div>
      </div>
    </section>
  );
}

/** Tourist on the left, host on the right, both live, for showing the whole story on one screen. */
export function DemoStage({ tourist, host }: { tourist: ReactNode; host: ReactNode }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-6 min-[1200px]:grid min-[1200px]:max-w-[62rem] min-[1200px]:grid-cols-2 min-[1200px]:gap-10">
      <PhoneFrame label="Tourist" hint="at the bus stop">
        {tourist}
      </PhoneFrame>
      <PhoneFrame label="Host" hint="at the guesthouse" wideOnly>
        {host}
      </PhoneFrame>
    </main>
  );
}

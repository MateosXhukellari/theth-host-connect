import { timelineLine } from "@/lib/ladder";
import { langAttrs, type PickupRequest } from "@/lib/pickup";

import { DemoBadge } from "./brand";

/** What happened so far, step by step, in the tourist's language. */
export function Timeline({ request }: { request: PickupRequest }) {
  if (request.history.length === 0) return null;
  return (
    <section
      aria-labelledby="timeline-heading"
      className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="timeline-heading" className="text-lg font-semibold">
          What happened
        </h2>
        <DemoBadge />
      </div>
      <ol {...langAttrs(request.touristLang)} className="space-y-3">
        {request.history.map((entry, index) => {
          const line = timelineLine(entry, request.touristLang);
          return (
            <li
              key={`${entry.at}-${entry.event}-${index}`}
              className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-3 border-s-2 border-primary ps-3"
            >
              <span dir="ltr" className="text-sm font-semibold text-muted-foreground tabular-nums">
                {line.time}
              </span>
              <div className="min-w-0">
                <p className="text-sm text-muted-foreground">{line.actor}</p>
                <p className="text-base font-semibold">{line.text}</p>
                {line.note && <p className="mt-1 text-base leading-relaxed">“{line.note}”</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

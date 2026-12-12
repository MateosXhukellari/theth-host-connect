import { Languages } from "lucide-react";
import { useId } from "react";

import { TOURIST_LANGS, touristLangSchema, type TouristLang } from "@/lib/pickup";

export function LanguagePicker({
  lang,
  onChange,
}: {
  lang: TouristLang;
  onChange: (lang: TouristLang) => void;
}) {
  const id = useId();
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-card">
      <label htmlFor={id} className="flex min-w-0 items-center gap-2.5 text-sm font-medium">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent">
          <Languages className="size-4.5 text-primary" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          Your language
          <span className="block text-xs font-normal text-muted-foreground">
            Messages are translated for you
          </span>
        </span>
      </label>
      <select
        id={id}
        value={lang}
        onChange={(event) => {
          const next = touristLangSchema.safeParse(event.target.value);
          if (next.success) onChange(next.data);
        }}
        className="h-11 cursor-pointer rounded-xl border border-input bg-background px-3 text-sm font-medium hover:border-stone focus-visible:outline-2 focus-visible:outline-ring"
      >
        {TOURIST_LANGS.map((option) => (
          <option key={option.code} value={option.code} lang={option.code}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

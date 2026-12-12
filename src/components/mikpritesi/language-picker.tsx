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
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-card">
      <label htmlFor={id} className="flex min-w-0 items-center gap-2 text-sm font-medium">
        <Languages className="size-5 shrink-0 text-primary" aria-hidden="true" />
        <span className="min-w-0">
          Your language
          <span className="block font-normal text-muted-foreground">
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
        className="h-12 rounded-xl border border-input bg-background px-3 text-base font-medium focus-visible:outline-2 focus-visible:outline-ring"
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

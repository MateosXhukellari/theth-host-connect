import { useRef, useState } from "react";

import { useTouristLang } from "@/hooks/use-tourist-lang";

import { isRequestId } from "@/lib/pickup-queries";
import type { Guesthouse } from "@/lib/pickup";

import { LanguagePicker } from "./language-picker";
import { GuesthousePicker } from "./guesthouse-picker";
import { RequestForm } from "./request-form";
import { StatusScreen } from "./status-screen";

export function TouristView({
  guesthouses,
  requestId,
  onCreated,
  onReset,
}: {
  guesthouses: Guesthouse[];
  requestId: string | undefined;
  onCreated: (id: string) => void;
  onReset: () => void;
}) {
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [lang, setLang] = useTouristLang();
  const top = useRef<HTMLDivElement>(null);
  const picked = guesthouses.find((guesthouse) => guesthouse.id === pickedId);

  if (isRequestId(requestId)) {
    return (
      <StatusScreen
        requestId={requestId}
        onReset={() => {
          setPickedId(null);
          onReset();
        }}
      />
    );
  }

  if (picked) {
    return (
      <div className="space-y-5">
        <LanguagePicker lang={lang} onChange={setLang} />
        <RequestForm
          guesthouse={picked}
          lang={lang}
          onBack={() => setPickedId(null)}
          onCreated={onCreated}
        />
      </div>
    );
  }

  return (
    <div ref={top} className="space-y-5">
      <LanguagePicker lang={lang} onChange={setLang} />
      <GuesthousePicker
        guesthouses={guesthouses}
        onPick={(id) => {
          setPickedId(id);
          // Inside a demo phone frame the frame scrolls, not the page.
          const frame = top.current?.closest("[data-phone-frame]");
          if (frame && frame.scrollHeight > frame.clientHeight) frame.scrollTo({ top: 0 });
          else window.scrollTo({ top: 0 });
        }}
      />
    </div>
  );
}

import { useState } from "react";

import { isRequestId } from "@/lib/pickup-queries";
import type { Guesthouse } from "@/lib/pickup";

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
      <RequestForm guesthouse={picked} onBack={() => setPickedId(null)} onCreated={onCreated} />
    );
  }

  return (
    <GuesthousePicker
      guesthouses={guesthouses}
      onPick={(id) => {
        setPickedId(id);
        window.scrollTo({ top: 0 });
      }}
    />
  );
}

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { supabase } from "@/integrations/supabase/client";

/**
 * Keeps the two views in sync: refetches when a request is created, changed or deleted.
 * Deletes (the demo reset) can't be filtered by id, so both views listen for all of them.
 * With a request id only that request is watched (tourist); without one, the whole inbox (host).
 */
export function usePickupRealtime(requestId: string | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const refresh = () => {
      if (requestId) {
        void queryClient.invalidateQueries({ queryKey: ["pickup-request", requestId] });
      } else {
        void queryClient.invalidateQueries({ queryKey: ["pickup-inbox"] });
      }
    };
    const name = `pickup-${requestId ?? "inbox"}-${Math.random().toString(36).slice(2)}`;
    const channel = supabase.channel(name);
    if (requestId) {
      channel.on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "pickup_requests",
          filter: `id=eq.${requestId}`,
        },
        refresh,
      );
    } else {
      channel
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "pickup_requests" },
          refresh,
        )
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "pickup_requests" },
          refresh,
        );
    }
    channel
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "pickup_requests" },
        refresh,
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient, requestId]);
}

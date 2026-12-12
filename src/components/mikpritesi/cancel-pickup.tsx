import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Ban, Loader2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { responderAt } from "@/lib/ladder";
import type { PickupRequest } from "@/lib/pickup";
import { cancelPickup } from "@/lib/pickup.functions";

import { ConfirmDialog } from "./confirm-dialog";

export function CancelPickup({ request }: { request: PickupRequest }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const cancel = useServerFn(cancelPickup);
  const mutation = useMutation({
    mutationFn: cancel,
    onSuccess: async (result) => {
      if (!result.ok) setProblem(result.message);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["pickup-request", request.id] }),
        queryClient.invalidateQueries({ queryKey: ["pickup-inbox"] }),
      ]);
    },
    onError: () => setProblem("The pickup could not be cancelled. Please try again."),
  });

  const host = responderAt(request.tier, request).name;

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        size="xl"
        className="w-full border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={() => setOpen(true)}
        disabled={mutation.isPending}
      >
        {mutation.isPending ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <Ban aria-hidden="true" />
        )}
        Cancel pickup
      </Button>
      {problem && (
        <p
          role="alert"
          className="rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive"
        >
          {problem}
        </p>
      )}
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Cancel this pickup?"
        description={
          request.status === "confirmed"
            ? `${host} has already confirmed. They will see straight away that you cancelled, so nobody drives out for nothing.`
            : `${host} will see that you no longer need a pickup.`
        }
        confirmLabel="Yes, cancel pickup"
        cancelLabel="Keep my pickup"
        onConfirm={() => {
          setProblem(null);
          mutation.mutate({ data: { id: request.id } });
        }}
      />
    </div>
  );
}

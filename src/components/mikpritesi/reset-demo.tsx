import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { resetDemo } from "@/lib/pickup.functions";

import { ConfirmDialog } from "./confirm-dialog";

/** Clears all demo pickup requests (guesthouses stay), behind a confirmation. */
export function ResetDemo({ variant }: { variant: "button" | "link" }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const reset = useServerFn(resetDemo);
  const mutation = useMutation({
    mutationFn: reset,
    onSuccess: async (result) => {
      setMessage(
        result.ok
          ? result.removed === 0
            ? "The host inbox was already empty."
            : `Demo reset: ${result.removed} pickup ${result.removed === 1 ? "request" : "requests"} deleted. The host inbox is empty.`
          : result.message,
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["pickup-inbox"] }),
        queryClient.invalidateQueries({ queryKey: ["pickup-request"] }),
      ]);
    },
    onError: () => setMessage("The demo could not be reset. Please try again."),
  });

  return (
    <>
      {variant === "button" ? (
        <Button
          type="button"
          variant="outline"
          size="xl"
          onClick={() => setOpen(true)}
          disabled={mutation.isPending}
        >
          {mutation.isPending ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Trash2 aria-hidden="true" />
          )}
          Reset demo
        </Button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          disabled={mutation.isPending}
          className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60"
        >
          Reset demo
        </button>
      )}
      {message && (
        <p role="status" className={variant === "button" ? "mt-3 font-medium" : "font-medium"}>
          {message}
        </p>
      )}
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Reset the demo?"
        description="This deletes all demo pickup requests. Guesthouses stay."
        confirmLabel="Delete all requests"
        cancelLabel="Keep them"
        onConfirm={() => {
          setMessage(null);
          mutation.mutate({});
        }}
      />
    </>
  );
}

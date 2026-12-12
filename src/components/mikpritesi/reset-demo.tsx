import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Trash2 } from "lucide-react";
import { useId, useState, type FormEvent } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetDemo } from "@/lib/pickup.functions";

/** Clears all demo pickup requests (guesthouses stay); the server checks the demo passcode. */
export function ResetDemo({ variant }: { variant: "button" | "link" }) {
  const id = useId();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const reset = useServerFn(resetDemo);
  const mutation = useMutation({
    mutationFn: reset,
    onSuccess: async (result) => {
      if (!result.ok) {
        setProblem(result.message);
        return;
      }
      setOpen(false);
      setPasscode("");
      setDone(
        result.removed === 0
          ? "The host inbox was already empty."
          : `Demo reset: ${result.removed} pickup ${result.removed === 1 ? "request" : "requests"} deleted. The host inbox is empty.`,
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["pickup-inbox"] }),
        queryClient.invalidateQueries({ queryKey: ["pickup-request"] }),
      ]);
    },
    onError: () => setProblem("The demo could not be reset. Please try again."),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    setProblem(null);
    if (passcode === "") {
      setProblem("Enter the demo passcode.");
      return;
    }
    mutation.mutate({ data: { passcode } });
  }

  function show() {
    setProblem(null);
    setDone(null);
    setPasscode("");
    setOpen(true);
  }

  return (
    <>
      {variant === "button" ? (
        <Button type="button" variant="outline" size="xl" onClick={show}>
          <Trash2 aria-hidden="true" />
          Reset demo
        </Button>
      ) : (
        <button
          type="button"
          onClick={show}
          className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
        >
          Reset demo
        </button>
      )}
      {done && (
        <p role="status" className={variant === "button" ? "mt-3 font-medium" : "font-medium"}>
          {done}
        </p>
      )}
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent className="max-w-[calc(100vw-2rem)] rounded-2xl sm:max-w-md">
          <form onSubmit={submit} className="space-y-4">
            <AlertDialogHeader>
              <AlertDialogTitle className="font-display text-xl">Reset the demo?</AlertDialogTitle>
              <AlertDialogDescription className="text-base">
                This deletes all demo pickup requests. Guesthouses stay.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-2">
              <Label htmlFor={id} className="text-base">
                Demo passcode
              </Label>
              <Input
                id={id}
                type="password"
                autoComplete="off"
                value={passcode}
                onChange={(event) => setPasscode(event.target.value)}
                maxLength={200}
                className="h-12 text-base"
              />
            </div>
            {problem && (
              <p
                role="alert"
                className="rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive"
              >
                {problem}
              </p>
            )}
            <AlertDialogFooter className="gap-2">
              <AlertDialogCancel type="button" className="h-12 rounded-xl text-base">
                Keep them
              </AlertDialogCancel>
              <Button
                type="submit"
                disabled={mutation.isPending}
                className="h-12 rounded-xl bg-destructive text-base text-destructive-foreground hover:bg-destructive/90"
              >
                {mutation.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
                Delete all requests
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

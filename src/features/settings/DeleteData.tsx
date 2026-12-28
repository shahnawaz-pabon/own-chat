"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { deleteAllData } from "@/lib/storage/delete-all";
import { resumeSaving, stopSaving } from "@/state/persistence";

export function DeleteData() {
  const [step, setStep] = useState<"idle" | "confirm" | "deleting" | "failed">("idle");

  const remove = async () => {
    setStep("deleting");
    stopSaving();
    try {
      await deleteAllData();
      location.reload();
    } catch {
      resumeSaving();
      setStep("failed");
    }
  };

  if (step === "idle") {
    return (
      <Button variant="danger" onClick={() => setStep("confirm")}>
        Delete all my data
      </Button>
    );
  }

  return (
    <fieldset aria-label="Delete all my data" className="space-y-3">
      <p role="alert">
        {step === "failed"
          ? "Your data could not be deleted. Close other Own Chat tabs and try again."
          : "This deletes every chat, connection and key saved in this browser. It cannot be undone."}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="danger" disabled={step === "deleting"} onClick={() => void remove()}>
          {step === "deleting" ? "Deleting…" : "Delete everything"}
        </Button>
        <Button disabled={step === "deleting"} onClick={() => setStep("idle")}>
          Keep my data
        </Button>
      </div>
    </fieldset>
  );
}

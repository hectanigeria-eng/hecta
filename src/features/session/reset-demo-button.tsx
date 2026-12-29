"use client";

import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useHectaStore } from "@/lib/store";

export function useResetDemo(): () => void {
  const resetSession = useHectaStore((state) => state.resetSession);

  return async () => {
    if (await resetSession()) toast.success("Returned to guest browsing.");
  };
}

export function ResetDemoButton({ className }: { className?: string }) {
  const handleReset = useResetDemo();

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={className}
      onClick={handleReset}
    >
      <ArrowCounterClockwiseIcon className="size-4" data-icon="inline-start" />
      Return to guest
    </Button>
  );
}

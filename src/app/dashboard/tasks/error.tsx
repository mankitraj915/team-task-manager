"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[500px] gap-4">
      <h2 className="text-2xl font-bold text-rose-500">System Desync Detected</h2>
      <p className="text-muted-foreground font-mono">
        {error.message || "A severe telemetry failure occurred."}
      </p>
      <Button onClick={() => reset()} variant="outline">
        Re-Hydrate Engine
      </Button>
    </div>
  );
}

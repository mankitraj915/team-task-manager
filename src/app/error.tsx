"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ServerCrash } from "lucide-react";

export default function ErrorPage({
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
    <div className="flex h-screen w-full flex-col items-center justify-center bg-background px-4">
      <div className="flex flex-col items-center space-y-4 text-center">
        <div className="rounded-full bg-destructive/10 p-4">
          <ServerCrash className="h-10 w-10 text-destructive" />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl">500 - Server Error</h1>
          <p className="text-muted-foreground">An unexpected error occurred on our end.</p>
        </div>
        <div className="pt-4 flex gap-4">
          <Button variant="outline" onClick={() => reset()}>
            Try again
          </Button>
          <Button render={<Link href="/dashboard" />}>
            Return to Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}

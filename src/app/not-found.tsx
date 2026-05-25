"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex h-screen w-full flex-col items-center justify-center bg-background px-4">
      <div className="flex flex-col items-center space-y-4 text-center">
        <div className="rounded-full bg-muted p-4">
          <FileQuestion className="h-10 w-10 text-muted-foreground" />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl">404 - Not Found</h1>
          <p className="text-muted-foreground">The resource you requested could not be found.</p>
        </div>
        <div className="pt-4">
          <Button render={<Link href="/dashboard" />}>
            Return to Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}

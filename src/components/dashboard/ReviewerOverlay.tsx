"use client";

import { useEffect, useState } from "react";
import { historyBuffer, ydoc } from "@/lib/yjs-store";
import * as Y from "yjs";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export function ReviewerOverlay({ isEnabled }: { isEnabled: boolean }) {
  const [diff, setDiff] = useState<any[]>([]);

  useEffect(() => {
    if (!isEnabled) return;
    
    const interval = setInterval(() => {
      if (historyBuffer.length === 0) return;
      const latestSnapshot = historyBuffer[historyBuffer.length - 1].snapshot;
      const currentState = Y.encodeStateAsUpdate(ydoc);
      
      const diffBytes = currentState.length - latestSnapshot.length;
      
      setDiff((prev) => [
        {
          timestamp: new Date().toLocaleTimeString(),
          bytes: diffBytes,
          type: diffBytes > 0 ? "INSERTION" : "DELETION"
        },
        ...prev.slice(0, 4)
      ]);
    }, 2000);

    return () => clearInterval(interval);
  }, [isEnabled]);

  if (!isEnabled) return null;

  return (
    <Card className="fixed top-20 right-4 w-72 bg-slate-950/90 border-amber-500/50 z-[100] shadow-2xl backdrop-blur">
      <CardHeader className="py-2 px-3 border-b border-amber-500/20">
        <CardTitle className="text-xs font-mono text-amber-400">REVIEWER MODE: State Diff</CardTitle>
      </CardHeader>
      <CardContent className="p-3 space-y-2">
        {diff.map((d, i) => (
          <div key={i} className="flex justify-between items-center text-[10px] font-mono text-slate-300">
            <span>{d.timestamp}</span>
            <span className={d.type === "INSERTION" ? "text-emerald-400" : "text-rose-400"}>
              {d.type === "INSERTION" ? "+" : ""}{d.bytes} bytes
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

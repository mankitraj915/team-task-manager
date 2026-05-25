"use client";

import { useEffect, useState } from "react";
import * as Y from "yjs";
import { ydoc } from "@/lib/yjs-store";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export function SyncDebugger() {
  const [vectorClock, setVectorClock] = useState<string>("{}");
  const [clientID, setClientID] = useState<number>(0);

  useEffect(() => {
    setClientID(ydoc.clientID);
    
    const updateDebugger = () => {
      const stateVector = Y.encodeStateVector(ydoc);
      const decoded = Object.fromEntries(
        Array.from(Y.decodeStateVector(stateVector).entries())
      );
      setVectorClock(JSON.stringify(decoded, null, 2));
    };

    ydoc.on("update", updateDebugger);
    updateDebugger();

    return () => ydoc.off("update", updateDebugger);
  }, []);

  return (
    <Card className="fixed bottom-4 right-4 w-64 bg-black/80 border-slate-700 z-50 shadow-xl backdrop-blur">
      <CardHeader className="py-2 px-3 border-b border-slate-700">
        <CardTitle className="text-xs font-mono text-emerald-400 flex items-center justify-between">
          <span>CRDT Vector State</span>
          <span className="text-[10px] text-slate-400">ID: {clientID}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <pre className="text-[10px] text-slate-300 p-3 max-h-32 overflow-auto font-mono custom-scrollbar">
          {vectorClock}
        </pre>
      </CardContent>
    </Card>
  );
}

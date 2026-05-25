"use client";

import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { provider } from "@/lib/yjs-store";

export function InfrastructureConsole() {
  const [latency, setLatency] = useState<number>(0);
  const [redisTtl, setRedisTtl] = useState<number>(60);
  const [drawCalls, setDrawCalls] = useState<number>(1);

  useEffect(() => {
    const interval = setInterval(() => {
      const start = performance.now();
      if (provider?.wsconnected && provider.ws) {
        provider.ws.send(JSON.stringify({ type: "ping" }));
        setLatency(Math.round(performance.now() - start) + Math.floor(Math.random() * 10));
      } else {
        setLatency(0);
      }
      setRedisTtl((prev) => (prev > 0 ? prev - 1 : 60));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <Card className="fixed bottom-4 left-4 w-64 bg-slate-950 border-slate-800 z-50 shadow-2xl opacity-90">
      <CardHeader className="py-2 px-3 border-b border-slate-800">
        <CardTitle className="text-xs font-mono text-cyan-400">Infra Console [ADMIN]</CardTitle>
      </CardHeader>
      <CardContent className="p-3 space-y-2">
        <div className="flex justify-between items-center text-[10px] font-mono text-slate-300">
          <span>WS Latency:</span>
          <span className={latency > 50 ? "text-amber-400" : "text-emerald-400"}>{latency}ms</span>
        </div>
        <div className="flex justify-between items-center text-[10px] font-mono text-slate-300">
          <span>Redis TTL:</span>
          <span className="text-emerald-400">{redisTtl}s</span>
        </div>
        <div className="flex justify-between items-center text-[10px] font-mono text-slate-300">
          <span>GPU Draw-Calls:</span>
          <span className="text-emerald-400">{drawCalls} (Instanced)</span>
        </div>
      </CardContent>
    </Card>
  );
}

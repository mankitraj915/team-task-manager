"use client";

import { useEffect, useState } from "react";
import { historyBuffer, ydoc } from "@/lib/yjs-store";
import * as Y from "yjs";
import { Card } from "@/components/ui/card";

export function TemporalScrubber({ onSnapshotRender }: { onSnapshotRender: (tasks: any[]) => void }) {
  const [index, setIndex] = useState<number>(historyBuffer.length - 1);
  const [maxIndex, setMaxIndex] = useState<number>(0);

  useEffect(() => {
    const i = setInterval(() => {
      setMaxIndex(historyBuffer.length - 1);
    }, 1000);
    return () => clearInterval(i);
  }, []);

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value);
    setIndex(val);
    
    if (val === maxIndex || !historyBuffer[val]) {
      onSnapshotRender([]);
      return;
    }

    const snapshotDoc = new Y.Doc();
    Y.applyUpdate(snapshotDoc, historyBuffer[val].snapshot);
    const shadowTasks = snapshotDoc.getArray("tasks").toArray();
    onSnapshotRender(shadowTasks);
    
    setTimeout(() => {
      snapshotDoc.destroy();
    }, 50);
  };

  if (maxIndex <= 0) return null;

  return (
    <Card className="fixed bottom-0 left-1/2 -translate-x-1/2 w-[600px] bg-slate-950/90 border-slate-800 z-50 p-4 shadow-2xl backdrop-blur flex flex-col gap-2 rounded-t-xl rounded-b-none">
      <div className="flex justify-between text-xs font-mono text-emerald-400">
        <span>Temporal Scrubber</span>
        <span>Snapshot: {index >= 0 ? new Date(historyBuffer[index]?.timestamp || Date.now()).toLocaleTimeString() : "LIVE"}</span>
      </div>
      <input
        type="range"
        min="0"
        max={maxIndex}
        value={index}
        onChange={handleScrub}
        className="w-full accent-emerald-500 cursor-ew-resize"
      />
    </Card>
  );
}

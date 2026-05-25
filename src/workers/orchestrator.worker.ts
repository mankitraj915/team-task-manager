/// <reference lib="webworker" />
import { TaskListMessage } from "../lib/proto-client";

self.onmessage = (e: MessageEvent) => {
  const { type, payload } = e.data;
  
  if (type === "SORT_AND_FILTER") {
    // payload is ArrayBuffer
    const buffer = new Uint8Array(payload);
    const decoded: any = TaskListMessage.decode(buffer);
    
    const sorted = decoded.tasks.sort((a: any, b: any) => {
      const weights: any = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
      const weightA = weights[a.priority] || 0;
      const weightB = weights[b.priority] || 0;
      if (weightA !== weightB) return weightB - weightA;
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
    
    const outBuffer = TaskListMessage.encode({ tasks: sorted }).finish();
    self.postMessage({ type: "SORTED_TASKS", payload: outBuffer.buffer }, [outBuffer.buffer]);
  }
};

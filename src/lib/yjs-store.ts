"use client";

import * as Y from "yjs";
import { IndexeddbPersistence } from "y-indexeddb";
import { WebsocketProvider } from "y-websocket";

declare global {
  var __ydoc: Y.Doc | undefined;
}

export const ydoc = globalThis.__ydoc || new Y.Doc();
if (process.env.NODE_ENV !== "production") globalThis.__ydoc = ydoc;

if (typeof window !== "undefined") {
  (window as any).SYSTEM_DIAGNOSTICS = () => {
    console.table({
      clientID: ydoc.clientID,
      vectorClock: Array.from(Y.encodeStateVector(ydoc)).reduce((a,b)=>a+b,0),
      historyBufferSize: historyBuffer.length
    });
  };
}

export let provider: WebsocketProvider | null = null;
export let idbPersistence: IndexeddbPersistence | null = null;

if (typeof window !== "undefined") {
  idbPersistence = new IndexeddbPersistence("taskforge-crdt", ydoc);
  
  provider = new WebsocketProvider(
    process.env.NEXT_PUBLIC_SYNC_ENGINE_URL || "ws://localhost:8080",
    "taskforge-room",
    ydoc
  );
}

export const ytasks = ydoc.getArray<any>("tasks");
export const yUndoManager = new Y.UndoManager(ytasks, {
  trackedOrigins: new Set([null])
});

export const historyBuffer: { timestamp: number; snapshot: Uint8Array }[] = [];
let mutationCount = 0;

ydoc.on("update", () => {
  mutationCount++;
  if (mutationCount >= 50) {
    historyBuffer.push({ timestamp: Date.now(), snapshot: Y.encodeStateAsUpdate(ydoc) });
    if (historyBuffer.length > 100) historyBuffer.shift();
    mutationCount = 0;
  }
});

if (typeof window !== "undefined") {
  setInterval(() => {
    if (mutationCount > 0) {
      historyBuffer.push({ timestamp: Date.now(), snapshot: Y.encodeStateAsUpdate(ydoc) });
      if (historyBuffer.length > 100) historyBuffer.shift();
      mutationCount = 0;
    }
  }, 30000);
}

export async function encryptDelta(delta: Uint8Array, key: CryptoKey): Promise<Uint8Array> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    delta.buffer as ArrayBuffer
  );
  const result = new Uint8Array(iv.length + encrypted.byteLength);
  result.set(iv, 0);
  result.set(new Uint8Array(encrypted), iv.length);
  return result;
}

export async function decryptDelta(encryptedData: Uint8Array, key: CryptoKey): Promise<Uint8Array> {
  const iv = encryptedData.slice(0, 12);
  const data = encryptedData.slice(12);
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    data.buffer as ArrayBuffer
  );
  return new Uint8Array(decrypted);
}

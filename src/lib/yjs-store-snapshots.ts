export const yUndoManager = new Y.UndoManager(ytasks);

export const historyBuffer: { timestamp: number; snapshot: Uint8Array }[] = [];
let mutationCount = 0;

ydoc.on("update", (update) => {
  mutationCount++;
  if (mutationCount >= 50) {
    historyBuffer.push({
      timestamp: Date.now(),
      snapshot: Y.encodeStateAsUpdate(ydoc)
    });
    mutationCount = 0;
  }
});

if (typeof window !== "undefined") {
  setInterval(() => {
    if (mutationCount > 0) {
      historyBuffer.push({
        timestamp: Date.now(),
        snapshot: Y.encodeStateAsUpdate(ydoc)
      });
      mutationCount = 0;
    }
  }, 30000);
}

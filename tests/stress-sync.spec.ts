import { test, expect } from '@playwright/test';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';

test('concurrent sync stress test', async ({ page }) => {
  const MOCK_USERS = 5;
  const MUTATIONS_PER_SEC = 100;
  
  const docs = Array.from({ length: MOCK_USERS }).map(() => new Y.Doc());
  const providers = docs.map(doc => new WebsocketProvider('ws://localhost:8080', 'taskforge-room', doc));
  
  await new Promise(resolve => setTimeout(resolve, 1000));

  const start = Date.now();
  for (let i = 0; i < MUTATIONS_PER_SEC; i++) {
    docs.forEach((doc, userIndex) => {
      const array = doc.getArray('tasks');
      array.push([{ id: `task-${userIndex}-${i}`, status: 'TODO' }]);
    });
  }

  await new Promise(resolve => setTimeout(resolve, 2000));

  providers.forEach(p => p.disconnect());

  const expectedTotal = MOCK_USERS * MUTATIONS_PER_SEC;
  
  // Chaos Recovery: Reconnect after disconnect
  docs[0].getArray('tasks').push([{ id: 'chaos-1', status: 'URGENT' }]);
  providers.forEach(p => p.connect());
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  // Split Brain Scenario
  providers[1].disconnect();
  for (let i=0; i<100; i++) {
    docs[1].getArray('tasks').push([{ id: `split-${i}`, status: 'TODO' }]);
  }
  providers[1].connect();
  await new Promise(resolve => setTimeout(resolve, 3000));

  docs.forEach(doc => {
    const array = doc.getArray('tasks');
    expect(array.length).toBeGreaterThanOrEqual(expectedTotal + 101);
  });

  providers.forEach(p => p.disconnect());
});

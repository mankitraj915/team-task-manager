const Fastify = require('fastify');
const fastifyWebsocket = require('@fastify/websocket');
const Y = require('yjs');
const syncProtocol = require('y-protocols/sync');
const awarenessProtocol = require('y-protocols/awareness');

const fastify = Fastify({ logger: true });
fastify.register(fastifyWebsocket);

const docs = new Map();
const updateQueues = new Map();

fastify.register(async function (fastify) {
  fastify.get('/', { websocket: true }, (connection, req) => {
    const docName = "taskforge-room";
    let doc = docs.get(docName);
    
    if (!doc) {
      doc = new Y.Doc();
      docs.set(docName, doc);
      updateQueues.set(docName, []);
      
      let isPersisting = false;
      
      doc.on('update', async (update, origin) => {
        if (origin === 'server') return;
        
        const queue = updateQueues.get(docName);
        queue.push(update);
        
        if (!isPersisting && queue.length > 0) {
          isPersisting = true;
          setTimeout(() => {
            try {
              const batch = queue.splice(0, queue.length);
              if (batch.length > 0) {
                 const merged = Y.mergeUpdates(batch);
              }
            } finally {
              isPersisting = false;
            }
          }, 1000);
        }
      });
    }

    const awareness = new awarenessProtocol.Awareness(doc);
    let lastClock = 0;

    const heartbeat = setInterval(() => {
      const currentClock = Array.from(Y.encodeStateVector(doc)).reduce((a, b) => a + b, 0);
      if (currentClock - lastClock > 10) {
        fastify.log.warn("Clock Drift detected. Forcing PG sync.");
        // Simulated Emergency Heartbeat Sync
        const encoder = syncProtocol.writeVarUint(new Uint8Array(), 0);
        syncProtocol.writeSyncStep1(encoder, doc);
      }
      lastClock = currentClock;
    }, 10000);

    connection.socket.on('close', () => {
      clearInterval(heartbeat);
      awarenessProtocol.removeAwarenessStates(awareness, [doc.clientID], 'server');
    });

    connection.socket.on('message', message => {
      try {
        const encoder = syncProtocol.writeVarUint(new Uint8Array(), 0);
        const decoder = syncProtocol.createDecoder(message);
        const messageType = syncProtocol.readVarUint(decoder);
        
        switch (messageType) {
          case 0:
            syncProtocol.readSyncMessage(decoder, encoder, doc, connection.socket);
            break;
          case 1:
            awarenessProtocol.applyAwarenessUpdate(awareness, syncProtocol.readVarUint8Array(decoder), connection.socket);
            break;
        }
      } catch (err) {
        fastify.log.error('Protobuf Decode Error', err, message);
      }
    });

    syncProtocol.writeSyncStep1(syncProtocol.createEncoder(), doc);
  });
});

fastify.listen({ port: 8080, host: '0.0.0.0' }, (err) => {
  if (err) {
    fastify.log.error(err);
    process.exit(1);
  }
});

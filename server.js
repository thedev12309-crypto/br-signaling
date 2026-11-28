const WebSocket = require("ws");
const wss = new WebSocket.Server({ port: process.env.PORT || 8080 });

const sessions = new Map();
const matchSeed = Math.floor(Math.random() * 999999);

wss.on("connection", (ws) => {
  const peerId = Math.floor(Math.random() * 2000000000) + 2;
  sessions.set(peerId, ws);

  ws.send(JSON.stringify({
    type: "welcome",
    id: peerId,
    seed: matchSeed,
    peers: Array.from(sessions.keys()).filter(id => id !== peerId)
  }));

  for (const [id, client] of sessions) {
    if (id !== peerId && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({ type: "peer_joined", id: peerId }));
    }
  }

  ws.on("message", (msg) => {
    const data = JSON.parse(msg);
    const target = sessions.get(data.to);
    if (target && target.readyState === WebSocket.OPEN) {
      data.from = peerId;
      target.send(JSON.stringify(data));
    }
  });

  ws.on("close", () => {
    sessions.delete(peerId);
    for (const client of sessions.values()) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify({ type: "peer_left", id: peerId }));
      }
    }
  });
});


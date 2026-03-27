const express = require("express");
const cors = require("cors");
const { WebSocketServer } = require("ws");
const http = require("http");
const { setupKafka, getKafkaStats } = require("./kafka");
const { startProducer } = require("./producer");
const { startConsumer, getRecentEvents } = require("./consumer");
const router = require("./routes");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: "*" }));
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api", router);

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/ws" });

const clients = new Set();

wss.on("connection", (ws) => {
  clients.add(ws);
  console.log(`[WS] Client connected — total: ${clients.size}`);

  // Send last 50 events on connect
  const recent = getRecentEvents();
  if (recent.length > 0) {
    ws.send(JSON.stringify({ type: "history", events: recent }));
  }

  ws.on("close", () => {
    clients.delete(ws);
    console.log(`[WS] Client disconnected — total: ${clients.size}`);
  });

  ws.on("error", (err) => {
    console.error("[WS] Error:", err.message);
    clients.delete(ws);
  });
});

// Broadcast a new event to all connected WebSocket clients
function broadcast(event) {
  const payload = JSON.stringify({ type: "event", event });
  for (const client of clients) {
    if (client.readyState === 1) {
      client.send(payload);
    }
  }
}

// Broadcast stats every 2 seconds
setInterval(() => {
  const stats = getKafkaStats();
  const payload = JSON.stringify({ type: "stats", stats });
  for (const client of clients) {
    if (client.readyState === 1) {
      client.send(payload);
    }
  }
}, 2000);

async function main() {
  try {
    await setupKafka();
    await startConsumer(broadcast);
    await startProducer();
    server.listen(PORT, () => {
      console.log(`[Server] Listening on http://0.0.0.0:${PORT}`);
    });
  } catch (err) {
    console.error("[Server] Fatal startup error:", err);
    process.exit(1);
  }
}

process.on("SIGTERM", async () => {
  console.log("[Server] SIGTERM received — shutting down");
  server.close(() => process.exit(0));
});

main();

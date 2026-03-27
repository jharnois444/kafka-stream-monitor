const { kafka, incrementConsumed } = require("./kafka");

const MAX_RECENT = 200;
const recentEvents = [];

let broadcastFn = null;

async function startConsumer(broadcast) {
  broadcastFn = broadcast;

  const consumer = kafka.consumer({
    groupId: "stream-monitor-group",
    sessionTimeout: 30000,
    heartbeatInterval: 3000,
  });

  await consumer.connect();
  console.log("[Consumer] Connected");

  await consumer.subscribe({
    topics: ["events.user", "events.system", "events.error", "events.metrics"],
    fromBeginning: false,
  });

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      try {
        const raw = message.value?.toString();
        if (!raw) return;

        const event = JSON.parse(raw);
        event.consumedAt = new Date().toISOString();
        event.consumerPartition = partition;

        // Ring buffer
        recentEvents.push(event);
        if (recentEvents.length > MAX_RECENT) {
          recentEvents.shift();
        }

        incrementConsumed(topic);

        if (broadcastFn) {
          broadcastFn(event);
        }
      } catch (err) {
        console.warn("[Consumer] Parse error:", err.message);
      }
    },
  });

  consumer.on("consumer.crash", ({ payload }) => {
    console.error("[Consumer] Crashed:", payload.error);
  });
}

function getRecentEvents() {
  return [...recentEvents].slice(-50);
}

module.exports = { startConsumer, getRecentEvents };

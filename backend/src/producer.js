const { v4: uuidv4 } = require("uuid");
const { kafka, incrementProduced } = require("./kafka");

const TOPICS = ["events.user", "events.system", "events.error", "events.metrics"];

// Realistic event payloads per topic
const eventGenerators = {
  "events.user": () => {
    const actions = ["login", "logout", "signup", "purchase", "view_product", "add_to_cart", "search", "checkout"];
    const regions = ["us-east", "us-west", "eu-central", "ap-south", "ap-northeast"];
    const action = actions[Math.floor(Math.random() * actions.length)];
    return {
      action,
      userId: `user_${Math.floor(Math.random() * 10000)}`,
      sessionId: uuidv4().slice(0, 8),
      region: regions[Math.floor(Math.random() * regions.length)],
      latencyMs: Math.floor(Math.random() * 400) + 20,
      metadata: {
        userAgent: "Mozilla/5.0",
        ip: `${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.x.x`,
      },
    };
  },
  "events.system": () => {
    const services = ["auth-service", "payment-gateway", "inventory-api", "notification-service", "search-service"];
    const levels = ["INFO", "INFO", "INFO", "WARN", "DEBUG"];
    const msgs = [
      "Health check passed",
      "Cache invalidated",
      "Replica synced",
      "Circuit breaker open",
      "Connection pool exhausted",
      "Retry attempt 1/3",
    ];
    return {
      service: services[Math.floor(Math.random() * services.length)],
      level: levels[Math.floor(Math.random() * levels.length)],
      message: msgs[Math.floor(Math.random() * msgs.length)],
      pid: Math.floor(Math.random() * 65535),
      host: `pod-${Math.floor(Math.random() * 20)}.default.svc`,
      memoryMb: Math.floor(Math.random() * 512) + 128,
    };
  },
  "events.error": () => {
    const codes = [400, 401, 403, 404, 429, 500, 502, 503];
    const services = ["auth-service", "payment-gateway", "inventory-api", "api-gateway"];
    const errorTypes = ["ValidationError", "TimeoutError", "AuthorizationError", "DatabaseError", "NetworkError"];
    return {
      code: codes[Math.floor(Math.random() * codes.length)],
      errorType: errorTypes[Math.floor(Math.random() * errorTypes.length)],
      service: services[Math.floor(Math.random() * services.length)],
      traceId: uuidv4(),
      message: "Request failed after retry exhaustion",
      stackDepth: Math.floor(Math.random() * 12) + 3,
    };
  },
  "events.metrics": () => {
    const metrics = ["cpu_usage", "memory_usage", "request_rate", "error_rate", "p99_latency", "cache_hit_ratio"];
    const metric = metrics[Math.floor(Math.random() * metrics.length)];
    const values = {
      cpu_usage: Math.random() * 100,
      memory_usage: Math.random() * 100,
      request_rate: Math.floor(Math.random() * 5000),
      error_rate: Math.random() * 5,
      p99_latency: Math.floor(Math.random() * 2000),
      cache_hit_ratio: Math.random() * 100,
    };
    return {
      metric,
      value: parseFloat(values[metric].toFixed(2)),
      unit: ["cpu_usage", "memory_usage", "error_rate", "cache_hit_ratio"].includes(metric) ? "%" : "ms",
      host: `node-${Math.floor(Math.random() * 5) + 1}`,
      cluster: "prod-us-east-1",
    };
  },
};

// Weighted topic selection (errors are rarer)
const topicWeights = [
  { topic: "events.user", weight: 40 },
  { topic: "events.system", weight: 30 },
  { topic: "events.metrics", weight: 22 },
  { topic: "events.error", weight: 8 },
];

function pickTopic() {
  const total = topicWeights.reduce((s, t) => s + t.weight, 0);
  let r = Math.random() * total;
  for (const { topic, weight } of topicWeights) {
    r -= weight;
    if (r <= 0) return topic;
  }
  return "events.user";
}

async function startProducer() {
  const producer = kafka.producer({
    allowAutoTopicCreation: true,
    transactionTimeout: 30000,
  });

  await producer.connect();
  console.log("[Producer] Connected");

  // Burst pattern: vary throughput between 1-5 events/interval
  async function emitBatch() {
    const batchSize = Math.floor(Math.random() * 4) + 1;
    const messages = [];

    for (let i = 0; i < batchSize; i++) {
      const topic = pickTopic();
      const payload = eventGenerators[topic]();
      const event = {
        id: uuidv4(),
        topic,
        timestamp: new Date().toISOString(),
        partition: Math.floor(Math.random() * 3),
        offset: Math.floor(Math.random() * 1000000),
        payload,
      };

      messages.push({ topic, event });
    }

    // Group by topic for efficient batching
    const byTopic = {};
    for (const { topic, event } of messages) {
      if (!byTopic[topic]) byTopic[topic] = [];
      byTopic[topic].push({
        key: event.payload.userId || event.payload.service || null,
        value: JSON.stringify(event),
      });
      incrementProduced(topic);
    }

    const topicMessages = Object.entries(byTopic).map(([topic, msgs]) => ({
      topic,
      messages: msgs,
    }));

    try {
      await producer.sendBatch({ topicMessages });
    } catch (err) {
      console.warn("[Producer] Send error:", err.message);
    }
  }

  // Emit every 400-800ms for realistic stream feel
  function scheduleNext() {
    const delay = Math.floor(Math.random() * 400) + 400;
    setTimeout(async () => {
      await emitBatch();
      scheduleNext();
    }, delay);
  }

  scheduleNext();
}

module.exports = { startProducer };

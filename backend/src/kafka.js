const { Kafka, logLevel } = require("kafkajs");

const BROKERS = (process.env.KAFKA_BROKERS || "localhost:9092").split(",");

const kafka = new Kafka({
  clientId: "kafka-stream-monitor",
  brokers: BROKERS,
  logLevel: logLevel.WARN,
  retry: {
    initialRetryTime: 300,
    retries: 10,
  },
});

const stats = {
  totalProduced: 0,
  totalConsumed: 0,
  byTopic: {
    "events.user": { produced: 0, consumed: 0 },
    "events.system": { produced: 0, consumed: 0 },
    "events.error": { produced: 0, consumed: 0 },
    "events.metrics": { produced: 0, consumed: 0 },
  },
  throughputHistory: [], // [{ts, count}] last 60 seconds
  errorRate: 0,
  startedAt: new Date().toISOString(),
};

// Rolling throughput window
let windowCount = 0;
setInterval(() => {
  const ts = Date.now();
  stats.throughputHistory.push({ ts, count: windowCount });
  if (stats.throughputHistory.length > 60) {
    stats.throughputHistory.shift();
  }
  windowCount = 0;
}, 1000);

async function setupKafka() {
  const admin = kafka.admin();
  await admin.connect();

  const topics = [
    { topic: "events.user", numPartitions: 3, replicationFactor: 1 },
    { topic: "events.system", numPartitions: 3, replicationFactor: 1 },
    { topic: "events.error", numPartitions: 2, replicationFactor: 1 },
    { topic: "events.metrics", numPartitions: 3, replicationFactor: 1 },
  ];

  await admin.createTopics({ topics, waitForLeaders: true });
  await admin.disconnect();
  console.log("[Kafka] Topics ready");
}

function incrementProduced(topic) {
  stats.totalProduced++;
  windowCount++;
  if (stats.byTopic[topic]) stats.byTopic[topic].produced++;
}

function incrementConsumed(topic) {
  stats.totalConsumed++;
  if (stats.byTopic[topic]) stats.byTopic[topic].consumed++;
}

function getKafkaStats() {
  const errorCount = stats.byTopic["events.error"].consumed;
  const total = stats.totalConsumed || 1;
  stats.errorRate = parseFloat(((errorCount / total) * 100).toFixed(2));
  return { ...stats };
}

module.exports = {
  kafka,
  setupKafka,
  incrementProduced,
  incrementConsumed,
  getKafkaStats,
};

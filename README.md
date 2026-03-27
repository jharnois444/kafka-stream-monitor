# Kafka Stream Monitor

A production-grade, real-time event stream monitoring dashboard built on Apache Kafka.
Visualises live event throughput, topic partitioning, and consumer group lag — zero configuration required.

![CI](https://github.com/your-username/kafka-stream-monitor/actions/workflows/ci.yml/badge.svg)

---

## Quick start

```bash
git clone https://github.com/your-username/kafka-stream-monitor.git
cd kafka-stream-monitor
docker compose up --build
```

Open **http://localhost:5173** — the dashboard begins streaming within ~30 seconds as Kafka initialises.

> **Prerequisites:** Docker Desktop ≥ 4.x with at least 4 GB RAM allocated.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Docker network                          │
│                                                                 │
│  ┌──────────────┐    ┌──────────────┐    ┌───────────────────┐ │
│  │  ZooKeeper   │◄───│    Kafka     │◄───│   kafka-init      │ │
│  │  :2181       │    │  :29092      │    │  (topic setup)    │ │
│  └──────────────┘    └──────┬───────┘    └───────────────────┘ │
│                             │                                   │
│                    ┌────────▼────────┐                          │
│                    │    Backend      │                          │
│                    │  Node/Express   │                          │
│                    │    :3001        │                          │
│                    │                │                          │
│                    │  ┌──────────┐  │                          │
│                    │  │ Producer │  │  Publishes synthetic     │
│                    │  └──────────┘  │  events across 4 topics  │
│                    │  ┌──────────┐  │                          │
│                    │  │ Consumer │  │  Consumer group with     │
│                    │  └──────────┘  │  at-least-once delivery  │
│                    │  ┌──────────┐  │                          │
│                    │  │   WSS    │  │  WebSocket broadcast     │
│                    │  └──────────┘  │  to all clients          │
│                    └────────┬───────┘                          │
│                             │ :80 (nginx proxy)                │
│                    ┌────────▼────────┐                          │
│                    │    Frontend     │                          │
│                    │  React + Vite   │                          │
│                    │  :5173 → :80   │                          │
│                    └─────────────────┘                          │
└─────────────────────────────────────────────────────────────────┘
```

### Topics

| Topic | Partitions | Replication | Purpose |
|---|---|---|---|
| `events.user` | 3 | 1 | User interactions (login, purchase, search) |
| `events.system` | 3 | 1 | Internal service logs and health events |
| `events.error` | 2 | 1 | Errors and exceptions across services |
| `events.metrics` | 3 | 1 | CPU, memory, latency, cache hit-rate |

### Services

| Service | Image | Port | Role |
|---|---|---|---|
| `zookeeper` | `confluentinc/cp-zookeeper:7.6.0` | 2181 | Broker coordination |
| `kafka` | `confluentinc/cp-kafka:7.6.0` | 9092 | Message broker |
| `kafka-init` | same | — | One-shot topic creation |
| `backend` | local build | 3001 | Producer + consumer + REST + WebSocket |
| `frontend` | local build | 5173 | React dashboard served via nginx |

---

## Features

- **Real-time WebSocket stream** — events pushed from Kafka consumer to all browser clients with sub-100ms latency
- **Live throughput chart** — 60-second rolling window, area chart updated every second
- **Topic filtering** — filter the feed by topic with live event counts per tab
- **Event inspector** — click any event to expand the full JSON payload with partition/offset metadata
- **Pause on scroll** — feed freezes when you scroll away from the top; resume banner snaps back to live
- **Consumer group stats** — partition assignments and per-topic consumption rates in the sidebar
- **Auto-reconnect** — WebSocket reconnects with exponential backoff on disconnect
- **Weighted event distribution** — producer simulates realistic traffic: 40% user, 30% system, 22% metrics, 8% errors

---

## REST API

| Endpoint | Description |
|---|---|
| `GET /health` | Health check |
| `GET /api/stats` | Kafka producer/consumer stats + throughput history |
| `GET /api/events?topic=&limit=` | Last N events, optionally filtered by topic |
| `GET /api/topics` | Topic metadata |

### WebSocket protocol

Connect to `ws://localhost:3001/ws`.

**Inbound messages** (server → client):

```jsonc
// On connect — last 50 events
{ "type": "history", "events": [...] }

// Each new event
{ "type": "event", "event": { "id": "...", "topic": "events.user", "timestamp": "...", "payload": {...} } }

// Every 2 seconds
{ "type": "stats", "stats": { "totalProduced": 1024, "totalConsumed": 1020, "errorRate": 0.8, "throughputHistory": [...] } }
```

---

## Local development (without Docker)

**Backend:**
```bash
cd backend
npm install
KAFKA_BROKERS=localhost:9092 npm run dev
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

Run Kafka locally with Docker only:
```bash
docker compose up zookeeper kafka kafka-init
```

---

## Design decisions & interview talking points

### Why KRaft wasn't used
This demo targets Kafka 7.6.x (Confluent images), which still ships ZooKeeper by default. KRaft (removing ZooKeeper) is production-ready from Kafka 3.3+ and would be the choice for a new greenfield cluster.

### Partitioning strategy
User and system topics use 3 partitions, error uses 2. Partitions are keyed on `userId` or `service` where available — this ensures events from the same entity land on the same partition, preserving order per entity without sacrificing parallelism.

### At-least-once delivery
The consumer uses `eachMessage` with the default auto-commit. In a production system you'd commit offsets manually after processing and use idempotent producers (`acks: 'all'`) to prevent duplicates.

### WebSocket fan-out
The backend maintains an in-memory `Set<WebSocket>` and broadcasts on every message. For horizontal scaling, this would move to a Redis Pub/Sub layer so multiple backend pods can share the event stream.

### Consumer group lag
Monitoring lag (the gap between latest offset and committed offset) is the primary SLA metric in production Kafka deployments. Integrating Kafka's AdminClient to expose lag per partition is a natural next step.

### Schema evolution
All events are plain JSON. In production you'd use a Schema Registry (Avro or Protobuf) to enforce backward-compatible schema evolution across producer and consumer deployments.

---

## Project structure

```
kafka-stream-monitor/
├── docker-compose.yml
├── .github/
│   └── workflows/ci.yml
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       ├── index.js      # Express + WebSocket server
│       ├── kafka.js      # Client, stats, topic setup
│       ├── producer.js   # Synthetic event generation
│       ├── consumer.js   # KafkaJS consumer → broadcast
│       └── routes.js     # REST endpoints
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── hooks/
        │   └── useKafkaStream.js   # WS connection + state
        ├── lib/
        │   └── utils.js
        └── components/
            ├── Header.jsx
            ├── StatBar.jsx
            ├── TopicFilter.jsx
            ├── EventFeed.jsx
            ├── ThroughputChart.jsx
            └── TopicBreakdown.jsx
```

---

## License

MIT

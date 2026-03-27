# Architecture Deep Dive

This document covers the system design decisions behind Kafka Stream Monitor.
It's written to serve as reference material for technical interviews.

---

## Data flow

```
Synthetic load generator
        │
        │  KafkaJS Producer
        │  Batch send (1–4 msgs / 400–800ms)
        │  Weighted topic distribution
        ▼
   Apache Kafka
   4 topics × 2–3 partitions
        │
        │  KafkaJS Consumer
        │  Consumer group: stream-monitor-group
        │  fromBeginning: false
        ▼
   Node.js backend
        │
        ├──► In-memory ring buffer (last 200 events)
        │
        ├──► Rolling stats aggregation (1s buckets, 60s window)
        │
        └──► WebSocket broadcast
                 │
                 │  ws:// or wss://
                 ▼
           React frontend
           └── useKafkaStream hook
               ├── Event feed (newest-first)
               ├── Throughput AreaChart
               └── Topic breakdown bars
```

---

## Kafka concepts demonstrated

### Topics and partitions

Each topic is divided into partitions — the unit of parallelism and ordering in Kafka.

```
events.user  (3 partitions)
  ├── partition 0:  userId hash → 0
  ├── partition 1:  userId hash → 1
  └── partition 2:  userId hash → 2
```

Messages with the same key always land in the same partition (consistent hashing).
This provides **per-key ordering** while allowing consumers to process different partitions in parallel.

### Consumer groups

A consumer group is a logical subscriber. Kafka distributes partitions across group members:

```
stream-monitor-group
  └── consumer-instance-1
        ├── events.user    [p0, p1, p2]
        ├── events.system  [p0, p1, p2]
        ├── events.error   [p0, p1]
        └── events.metrics [p0, p1, p2]
```

If you added a second backend pod, Kafka would rebalance the partition assignment automatically.

### Offset management

Each message has a monotonically increasing offset within its partition.
The consumer commits its position after processing. On restart, it resumes from the last committed offset.

```
Partition 0 offsets:
[0] [1] [2] [3] [4] [5] ...
                 ▲
         committed offset = 3
         next to process  = 4
```

---

## Scaling considerations

### Current (single-node, demo)

- Single broker, replication factor 1
- Single backend instance, in-memory fan-out
- No persistence beyond Kafka's 1-hour log retention

### Path to production

| Concern | Current | Production approach |
|---|---|---|
| Broker availability | 1 broker, RF=1 | ≥3 brokers, RF=3, min-ISR=2 |
| Consumer scaling | 1 instance | Add pods; Kafka rebalances partitions |
| WebSocket fan-out | In-memory Set | Redis Pub/Sub between backend pods |
| Schema enforcement | Raw JSON | Confluent Schema Registry (Avro/Protobuf) |
| Offset management | Auto-commit | Manual commit after idempotent processing |
| Monitoring | Custom dashboard | Kafka Exporter + Prometheus + Grafana |
| TLS | None (internal net) | SSL listeners + ACLs |
| Consumer lag | Not tracked | AdminClient.listOffsets() per partition |

---

## Producer design

The synthetic producer uses a weighted random topic selector and per-topic event generators
to simulate realistic e-commerce traffic:

```
Topic weights:
  events.user    40%  (dominant — most apps are user-driven)
  events.system  30%  (internal chatter)
  events.metrics 22%  (telemetry)
  events.error    8%  (tail of errors)

Batch strategy:
  1–4 messages per batch
  400–800ms jitter between batches
  → approx 3–5 events/sec average, with burst headroom
```

This produces a natural-looking throughput chart with variance rather than a flat line.

---

## Consumer group lag — the key SLA metric

Consumer lag = (latest offset in partition) − (consumer's committed offset)

High lag means consumers are falling behind producers.
In production you alert on lag > N messages sustained for > T seconds.

```
lag = latest_offset - committed_offset

Example:
  latest_offset    = 10,482
  committed_offset =  9,991
  lag              =    491 messages
```

Kafka's AdminClient API provides `listOffsets()` and `listConsumerGroupOffsets()`
to compute this. Adding a `/api/lag` endpoint would be a natural next feature.

---

## WebSocket protocol design

Three message types keep the protocol simple and stateless:

```
server → client:

  history   Sent once on connect. Last 50 events (ring buffer).
            Lets the UI populate before the first live event arrives.

  event     One new event. Emitted immediately after consumer receives it.
            Keeps end-to-end latency minimal.

  stats     Sent every 2 seconds. Decoupled from event rate.
            Prevents stat updates from flooding slow clients.
```

The 2-second stats interval is a deliberate choice: stat accuracy degrades slowly,
while event accuracy must be immediate. Decoupling the two frequencies simplifies
back-pressure handling.

---

## Frontend state management

No external state library. Everything lives in the `useKafkaStream` hook:

```
WebSocket message
      │
      ▼
   switch (type)
      ├── "history" → setEvents(payload.events.reverse())
      ├── "event"   → setEvents(prev => [event, ...prev].slice(0, 300))
      └── "stats"   → setStats(payload.stats)
```

The 300-event cap prevents unbounded memory growth.
The ring buffer in the backend (200 events) plus the 300-event frontend cap means
a freshly connected client sees up to 50 events from history, then begins receiving live.

---

## Pause-on-scroll UX

When the user scrolls away from the top of the event feed, the stream is "paused":

1. A ref tracks scroll position via a passive scroll listener
2. When `scrollTop > 40`, the display list is frozen (copied from live state)
3. New events continue to arrive in React state — they are just not rendered
4. A "Resume ↑" banner lets the user snap back to live
5. On resume, frozen state is cleared and the live list re-renders from current state

This prevents the jarring experience of rows shifting under the user's cursor
while they're trying to read an event.

---

## Questions this project is designed to answer

- *"Explain Kafka's delivery guarantees."* → at-least-once via offset auto-commit; see producer.js acks config
- *"How would you scale this horizontally?"* → Redis fan-out + consumer group rebalancing
- *"What's consumer lag and why does it matter?"* → ARCHITECTURE.md + AdminClient path
- *"How do you handle schema evolution?"* → Schema Registry discussion
- *"Why partitions? Why 3?"* → Per-entity ordering + parallelism; 3 matches a 3-node broker cluster
- *"How does WebSocket fit with Kafka?"* → Kafka is the durable log; WS is the delivery mechanism to browsers

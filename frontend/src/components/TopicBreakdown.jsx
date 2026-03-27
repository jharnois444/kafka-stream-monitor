import { TOPICS, topicMeta, formatNumber } from "../lib/utils";

function TopicRow({ topic, consumed, total }) {
  const meta = topicMeta(topic);
  const label = topic.replace("events.", "");
  const pct = total > 0 ? Math.round((consumed / total) * 100) : 0;

  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: meta.color, display: "inline-block", flexShrink: 0 }} />
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-secondary)" }}>{label}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: meta.color, fontWeight: 600 }}>
            {formatNumber(consumed)}
          </span>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--text-muted)", minWidth: 28, textAlign: "right" }}>
            {pct}%
          </span>
        </div>
      </div>
      <div style={{ height: 3, background: "var(--bg-elevated)", borderRadius: 2, overflow: "hidden" }}>
        <div style={{
          height: "100%",
          width: `${pct}%`,
          background: meta.color,
          borderRadius: 2,
          transition: "width 600ms ease",
          opacity: 0.8,
        }} />
      </div>
    </div>
  );
}

export default function TopicBreakdown({ stats, allEvents }) {
  // Count from live event buffer
  const counts = {};
  for (const e of allEvents) {
    counts[e.topic] = (counts[e.topic] || 0) + 1;
  }
  const total = allEvents.length || 1;

  return (
    <div style={{ padding: "14px 16px", flex: 1, overflow: "auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <span style={{ fontSize: 10, fontFamily: "var(--font-mono)", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em" }}>
          Topic breakdown
        </span>
        <span style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "var(--text-muted)" }}>
          last {allEvents.length} events
        </span>
      </div>

      {TOPICS.map((t) => (
        <TopicRow
          key={t.id}
          topic={t.id}
          consumed={counts[t.id] || 0}
          total={total}
        />
      ))}

      <div style={{ marginTop: 20, padding: "12px", background: "var(--bg-elevated)", borderRadius: 8, border: "1px solid var(--border)" }}>
        <div style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 8 }}>
          Consumer group
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          {["stream-monitor-group"].map(g => (
            <div key={g} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#00d68f" }} />
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-secondary)" }}>{g}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ marginTop: 12, padding: "12px", background: "var(--bg-elevated)", borderRadius: 8, border: "1px solid var(--border)" }}>
        <div style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 8 }}>
          Partitions
        </div>
        {TOPICS.map(t => {
          const meta = topicMeta(t.id);
          const partitions = t.id === "events.error" ? 2 : 3;
          return (
            <div key={t.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 5 }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)" }}>
                {t.id.replace("events.", "")}
              </span>
              <div style={{ display: "flex", gap: 3 }}>
                {Array.from({ length: partitions }).map((_, i) => (
                  <div key={i} style={{ width: 14, height: 14, borderRadius: 3, background: `${meta.color}25`, border: `1px solid ${meta.color}50`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <span style={{ fontSize: 7, fontFamily: "var(--font-mono)", color: meta.color, fontWeight: 600 }}>{i}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

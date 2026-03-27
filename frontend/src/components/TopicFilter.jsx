import { TOPICS, topicMeta } from "../lib/utils";

export default function TopicFilter({ active, onChange, allEvents }) {
  const counts = {};
  for (const e of allEvents) {
    counts[e.topic] = (counts[e.topic] || 0) + 1;
  }

  const tabs = [{ id: "all", label: "all topics", color: "var(--text-secondary)" }, ...TOPICS];

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 2, height: 38 }}>
      {tabs.map((t) => {
        const isActive = active === t.id;
        const meta = t.id === "all" ? { color: "#8892a4", bg: "rgba(136,146,164,0.1)" } : topicMeta(t.id);
        const count = t.id === "all" ? allEvents.length : (counts[t.id] || 0);

        return (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 12px",
              borderRadius: "6px 6px 0 0",
              border: "none",
              background: isActive ? "var(--bg-elevated)" : "transparent",
              color: isActive ? meta.color : "var(--text-muted)",
              fontFamily: "var(--font-mono)",
              fontSize: 11,
              fontWeight: isActive ? 600 : 400,
              cursor: "pointer",
              borderTop: isActive ? `1px solid ${meta.color}60` : "1px solid transparent",
              borderLeft: isActive ? `1px solid var(--border-bright)` : "1px solid transparent",
              borderRight: isActive ? `1px solid var(--border-bright)` : "1px solid transparent",
              transition: "all var(--transition)",
              position: "relative",
              bottom: -1,
            }}
          >
            {t.id !== "all" && (
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: meta.color, display: "inline-block", flexShrink: 0 }} />
            )}
            {t.label || t.id}
            <span style={{
              fontSize: 9,
              padding: "1px 5px",
              borderRadius: 3,
              background: isActive ? `${meta.color}20` : "var(--bg-elevated)",
              color: isActive ? meta.color : "var(--text-muted)",
              fontWeight: 600,
              minWidth: 20,
              textAlign: "center",
            }}>
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

import { formatNumber } from "../lib/utils";

function Stat({ label, value, color, unit }) {
  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      gap: 2,
      padding: "10px 16px",
      borderRight: "1px solid var(--border)",
    }}>
      <span style={{ fontSize: 10, fontFamily: "var(--font-mono)", color: "var(--text-muted)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
        {label}
      </span>
      <div style={{ display: "flex", alignItems: "baseline", gap: 3 }}>
        <span style={{ fontSize: 20, fontWeight: 600, color: color || "var(--text-primary)", fontVariantNumeric: "tabular-nums", letterSpacing: "-0.02em" }}>
          {value ?? "—"}
        </span>
        {unit && <span style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>{unit}</span>}
      </div>
    </div>
  );
}

export default function StatBar({ stats }) {
  const throughput = stats?.throughputHistory?.slice(-1)[0]?.count ?? 0;
  const avgThroughput = stats?.throughputHistory?.length
    ? Math.round(stats.throughputHistory.reduce((s, h) => s + h.count, 0) / stats.throughputHistory.length)
    : 0;

  return (
    <div style={{ display: "flex", alignItems: "stretch", height: 58 }}>
      <Stat label="Produced"  value={formatNumber(stats?.totalProduced)}  color="#4d9fff" />
      <Stat label="Consumed"  value={formatNumber(stats?.totalConsumed)}  color="#00d68f" />
      <Stat label="Throughput" value={throughput} unit="evt/s" color="#ffb347" />
      <Stat label="Avg/s"     value={avgThroughput} color="#b48fff" />
      <Stat label="Error rate" value={stats?.errorRate ?? "0.00"} unit="%" color={stats?.errorRate > 5 ? "#ff4d6d" : "var(--text-primary)"} />
      <div style={{ flex: 1 }} />
      <div style={{ display: "flex", alignItems: "center", padding: "0 16px", gap: 8 }}>
        <span style={{ fontSize: 10, fontFamily: "var(--font-mono)", color: "var(--text-muted)" }}>BROKERS</span>
        <div style={{ display: "flex", gap: 4 }}>
          {[1].map(i => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 4, background: "var(--bg-elevated)", border: "1px solid var(--border)", padding: "2px 8px", borderRadius: 4 }}>
              <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#00d68f" }} />
              <span style={{ fontSize: 10, fontFamily: "var(--font-mono)", color: "var(--text-secondary)" }}>broker-{i}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

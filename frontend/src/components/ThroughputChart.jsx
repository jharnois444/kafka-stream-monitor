import { AreaChart, Area, ResponsiveContainer, Tooltip, XAxis } from "recharts";

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "var(--bg-card)",
      border: "1px solid var(--border-bright)",
      padding: "4px 8px",
      borderRadius: 4,
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      color: "var(--text-secondary)",
    }}>
      {payload[0].value} evt/s
    </div>
  );
};

export default function ThroughputChart({ stats }) {
  const history = stats?.throughputHistory ?? [];
  const data = history.map((h, i) => ({ t: i, count: h.count }));
  const peak = Math.max(...data.map(d => d.count), 1);

  return (
    <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", flexShrink: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <span style={{ fontSize: 10, fontFamily: "var(--font-mono)", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em" }}>
          Throughput / sec
        </span>
        <span style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "#ffb347", fontWeight: 600 }}>
          {data[data.length - 1]?.count ?? 0} <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>now</span>
        </span>
      </div>

      <div style={{ height: 64 }}>
        {data.length > 1 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="tpGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%"   stopColor="#ffb347" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#ffb347" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis hide dataKey="t" />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="count"
                stroke="#ffb347"
                strokeWidth={1.5}
                fill="url(#tpGrad)"
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)" }}>collecting data…</span>
          </div>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
        <span style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "var(--text-muted)" }}>60s window</span>
        <span style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "var(--text-muted)" }}>peak: {peak}</span>
      </div>
    </div>
  );
}

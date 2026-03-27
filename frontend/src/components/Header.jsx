import { formatNumber } from "../lib/utils";

const statusConfig = {
  connected:    { color: "#00d68f", label: "LIVE",         pulse: true  },
  connecting:   { color: "#ffb347", label: "CONNECTING",   pulse: true  },
  disconnected: { color: "#ff4d6d", label: "DISCONNECTED", pulse: false },
};

export default function Header({ status, stats }) {
  const s = statusConfig[status] || statusConfig.disconnected;

  return (
    <header style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "0 20px",
      height: 52,
      borderBottom: "1px solid var(--border)",
      background: "var(--bg-surface)",
      flexShrink: 0,
      zIndex: 10,
    }}>
      {/* Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
          <circle cx="11" cy="5"  r="3" fill="#00d68f" />
          <circle cx="4"  cy="17" r="3" fill="#4d9fff" />
          <circle cx="18" cy="17" r="3" fill="#b48fff" />
          <line x1="11" y1="8"  x2="4"  y2="14" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
          <line x1="11" y1="8"  x2="18" y2="14" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
          <line x1="4"  y1="17" x2="18" y2="17" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
        </svg>
        <span style={{ fontWeight: 600, fontSize: 15, letterSpacing: "0.02em", color: "var(--text-primary)" }}>
          Kafka Stream Monitor
        </span>
        <span style={{
          fontSize: 10,
          fontFamily: "var(--font-mono)",
          color: "var(--text-muted)",
          background: "var(--bg-elevated)",
          border: "1px solid var(--border)",
          padding: "1px 6px",
          borderRadius: 3,
          letterSpacing: "0.05em",
        }}>
          v1.0
        </span>
      </div>

      {/* Right side */}
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        {stats && (
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)" }}>
            {formatNumber(stats.totalConsumed)} events consumed
          </span>
        )}

        {/* Status pill */}
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          padding: "4px 10px",
          borderRadius: 20,
          background: `${s.color}14`,
          border: `1px solid ${s.color}40`,
        }}>
          <div style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: s.color,
            animation: s.pulse ? "pulse-dot 1.8s ease-in-out infinite" : "none",
          }} />
          <span style={{
            fontFamily: "var(--font-mono)",
            fontSize: 10,
            fontWeight: 600,
            color: s.color,
            letterSpacing: "0.08em",
          }}>
            {s.label}
          </span>
        </div>
      </div>
    </header>
  );
}

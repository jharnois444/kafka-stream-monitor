import { useState, useRef, useEffect } from "react";
import { topicMeta, formatTimestamp } from "../lib/utils";

function EventRow({ event, onClick, isSelected }) {
  const meta = topicMeta(event.topic);
  const topicLabel = event.topic.replace("events.", "");

  return (
    <div
      onClick={() => onClick(event)}
      style={{
        display: "grid",
        gridTemplateColumns: "80px 90px 1fr auto",
        alignItems: "center",
        gap: 12,
        padding: "7px 20px",
        borderBottom: "1px solid var(--border)",
        cursor: "pointer",
        background: isSelected ? "var(--bg-elevated)" : "transparent",
        borderLeft: isSelected ? `2px solid ${meta.color}` : "2px solid transparent",
        animation: "slide-in 200ms ease",
        transition: "background var(--transition)",
      }}
    >
      {/* Timestamp */}
      <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)", letterSpacing: "0.02em" }}>
        {formatTimestamp(event.timestamp)}
      </span>

      {/* Topic badge */}
      <span style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        fontSize: 10,
        fontFamily: "var(--font-mono)",
        fontWeight: 600,
        color: meta.color,
        background: meta.bg,
        padding: "2px 7px",
        borderRadius: 4,
        border: `1px solid ${meta.color}30`,
        letterSpacing: "0.04em",
        width: "fit-content",
      }}>
        <span style={{ width: 5, height: 5, borderRadius: "50%", background: meta.color, flexShrink: 0 }} />
        {topicLabel}
      </span>

      {/* Payload preview */}
      <span style={{
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--text-secondary)",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
      }}>
        {JSON.stringify(event.payload)}
      </span>

      {/* Partition/offset */}
      <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)", whiteSpace: "nowrap" }}>
        p{event.partition ?? 0}
      </span>
    </div>
  );
}

function EventDetail({ event, onClose }) {
  const meta = topicMeta(event.topic);
  if (!event) return null;

  return (
    <div style={{
      borderTop: `2px solid ${meta.color}40`,
      background: "var(--bg-card)",
      padding: "16px 20px",
      flexShrink: 0,
      maxHeight: 280,
      overflow: "auto",
      animation: "fade-in 150ms ease",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: meta.color, fontWeight: 600 }}>
            {event.topic}
          </span>
          <span style={{ fontSize: 10, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
            id: {event.id}
          </span>
        </div>
        <button onClick={onClose} style={{
          background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: 16, lineHeight: 1, padding: "0 4px",
        }}>×</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 12 }}>
        {[
          ["Produced at", event.timestamp],
          ["Consumed at", event.consumedAt],
          ["Partition",   event.partition ?? "—"],
          ["Offset",      event.offset ?? "—"],
        ].map(([k, v]) => (
          <div key={k}>
            <div style={{ fontSize: 9, color: "var(--text-muted)", fontFamily: "var(--font-mono)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 2 }}>{k}</div>
            <div style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--text-secondary)" }}>{String(v)}</div>
          </div>
        ))}
      </div>

      <div style={{ fontSize: 9, color: "var(--text-muted)", fontFamily: "var(--font-mono)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 6 }}>Payload</div>
      <pre style={{
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--text-mono)",
        background: "var(--bg-base)",
        border: "1px solid var(--border)",
        borderRadius: 6,
        padding: "10px 12px",
        overflow: "auto",
        lineHeight: 1.6,
        margin: 0,
      }}>
        {JSON.stringify(event.payload, null, 2)}
      </pre>
    </div>
  );
}

export default function EventFeed({ events }) {
  const [selected, setSelected] = useState(null);
  const [paused, setPaused] = useState(false);
  const [frozenEvents, setFrozenEvents] = useState([]);
  const feedRef = useRef(null);
  const atTopRef = useRef(true);

  // Track scroll position
  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    const onScroll = () => {
      atTopRef.current = el.scrollTop < 40;
      if (!atTopRef.current && !paused) setPaused(true);
      if (atTopRef.current && paused) {
        setPaused(false);
        setFrozenEvents([]);
      }
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [paused]);

  // Freeze display when scrolled away from top
  const displayEvents = paused ? frozenEvents : events;
  useEffect(() => {
    if (paused) setFrozenEvents(events);
  }, [events, paused]);

  function handleSelect(event) {
    setSelected((prev) => (prev?.id === event.id ? null : event));
  }

  function handleResume() {
    setPaused(false);
    setFrozenEvents([]);
    if (feedRef.current) feedRef.current.scrollTop = 0;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "hidden" }}>
      {/* Column headers */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "80px 90px 1fr auto",
        gap: 12,
        padding: "6px 20px",
        borderBottom: "1px solid var(--border)",
        background: "var(--bg-surface)",
        flexShrink: 0,
      }}>
        {["timestamp", "topic", "payload", "part"].map((h) => (
          <span key={h} style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
            {h}
          </span>
        ))}
      </div>

      {/* Pause banner */}
      {paused && (
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "6px 20px",
          background: "rgba(255,179,71,0.08)",
          borderBottom: "1px solid rgba(255,179,71,0.2)",
          flexShrink: 0,
        }}>
          <span style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "#ffb347" }}>
            ⏸ Stream paused — scrolled away from live feed
          </span>
          <button onClick={handleResume} style={{
            fontSize: 10, fontFamily: "var(--font-mono)", color: "#ffb347",
            background: "rgba(255,179,71,0.1)", border: "1px solid rgba(255,179,71,0.3)",
            padding: "3px 10px", borderRadius: 4, cursor: "pointer",
          }}>
            Resume ↑
          </button>
        </div>
      )}

      {/* Feed */}
      <div ref={feedRef} style={{ flex: 1, overflow: "auto" }}>
        {displayEvents.length === 0 ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 8, color: "var(--text-muted)" }}>
            <div style={{ fontSize: 28, opacity: 0.3 }}>⚡</div>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 12 }}>Waiting for events…</span>
          </div>
        ) : (
          displayEvents.map((event) => (
            <EventRow
              key={event.id}
              event={event}
              onClick={handleSelect}
              isSelected={selected?.id === event.id}
            />
          ))
        )}
      </div>

      {/* Detail panel */}
      {selected && <EventDetail event={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

export const TOPICS = [
  { id: "events.user",    label: "user",    color: "#4d9fff", bg: "rgba(77,159,255,0.1)"  },
  { id: "events.system",  label: "system",  color: "#00d68f", bg: "rgba(0,214,143,0.1)"   },
  { id: "events.error",   label: "error",   color: "#ff4d6d", bg: "rgba(255,77,109,0.1)"  },
  { id: "events.metrics", label: "metrics", color: "#b48fff", bg: "rgba(180,143,255,0.1)" },
];

export function topicMeta(topicId) {
  return TOPICS.find((t) => t.id === topicId) || { label: topicId, color: "#8892a4", bg: "rgba(136,146,164,0.1)" };
}

export function formatTimestamp(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" }) +
    "." + String(d.getMilliseconds()).padStart(3, "0");
}

export function formatNumber(n) {
  if (n == null) return "—";
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000)     return (n / 1_000).toFixed(1) + "K";
  return String(n);
}

export function relativeTime(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 1000) return "just now";
  if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`;
  return `${Math.floor(diff / 60000)}m ago`;
}

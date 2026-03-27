import { useEffect, useRef, useState, useCallback } from "react";

const WS_URL =
  typeof window !== "undefined"
    ? `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}/ws`
    : "ws://localhost:3001/ws";

const MAX_EVENTS = 300;

export function useKafkaStream() {
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState(null);
  const [status, setStatus] = useState("connecting"); // connecting | connected | disconnected
  const [filter, setFilter] = useState("all");
  const wsRef = useRef(null);
  const reconnectTimer = useRef(null);
  const attemptsRef = useRef(0);

  const connect = useCallback(() => {
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus("connected");
      attemptsRef.current = 0;
    };

    ws.onmessage = (msg) => {
      try {
        const data = JSON.parse(msg.data);

        if (data.type === "event") {
          setEvents((prev) => {
            const next = [data.event, ...prev];
            return next.length > MAX_EVENTS ? next.slice(0, MAX_EVENTS) : next;
          });
        } else if (data.type === "history") {
          setEvents(data.events.slice().reverse());
        } else if (data.type === "stats") {
          setStats(data.stats);
        }
      } catch (_) {}
    };

    ws.onclose = () => {
      setStatus("disconnected");
      wsRef.current = null;
      const delay = Math.min(1000 * 2 ** attemptsRef.current, 16000);
      attemptsRef.current++;
      reconnectTimer.current = setTimeout(connect, delay);
    };

    ws.onerror = () => ws.close();
  }, []);

  useEffect(() => {
    connect();
    return () => {
      clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const filteredEvents =
    filter === "all" ? events : events.filter((e) => e.topic === filter);

  return { events: filteredEvents, allEvents: events, stats, status, filter, setFilter };
}

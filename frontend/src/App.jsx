import { useKafkaStream } from "./hooks/useKafkaStream";
import Header from "./components/Header";
import StatBar from "./components/StatBar";
import TopicFilter from "./components/TopicFilter";
import EventFeed from "./components/EventFeed";
import ThroughputChart from "./components/ThroughputChart";
import TopicBreakdown from "./components/TopicBreakdown";

export default function App() {
  const { events, allEvents, stats, status, filter, setFilter } = useKafkaStream();

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", overflow: "hidden" }}>
      <Header status={status} stats={stats} />

      <div style={{ padding: "0 20px", borderBottom: "1px solid var(--border)" }}>
        <StatBar stats={stats} />
      </div>

      <div style={{ padding: "12px 20px 0", borderBottom: "1px solid var(--border)" }}>
        <TopicFilter active={filter} onChange={setFilter} allEvents={allEvents} />
      </div>

      <div style={{ display: "flex", flex: 1, overflow: "hidden", gap: 0 }}>
        {/* Main feed */}
        <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <EventFeed events={events} />
        </div>

        {/* Right panel */}
        <div style={{
          width: 300,
          borderLeft: "1px solid var(--border)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          background: "var(--bg-surface)",
        }}>
          <ThroughputChart stats={stats} />
          <TopicBreakdown stats={stats} allEvents={allEvents} />
        </div>
      </div>
    </div>
  );
}

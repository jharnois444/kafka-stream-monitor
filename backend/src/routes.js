const express = require("express");
const { getKafkaStats } = require("./kafka");
const { getRecentEvents } = require("./consumer");

const router = express.Router();

router.get("/stats", (req, res) => {
  res.json(getKafkaStats());
});

router.get("/events", (req, res) => {
  const { topic, limit = 50 } = req.query;
  let events = getRecentEvents();
  if (topic) {
    events = events.filter((e) => e.topic === topic);
  }
  res.json(events.slice(-parseInt(limit)));
});

router.get("/topics", (req, res) => {
  const topics = [
    { name: "events.user", partitions: 3, description: "User interaction events" },
    { name: "events.system", partitions: 3, description: "Internal service logs" },
    { name: "events.error", partitions: 2, description: "Error and exception events" },
    { name: "events.metrics", partitions: 3, description: "System performance metrics" },
  ];
  res.json(topics);
});

module.exports = router;

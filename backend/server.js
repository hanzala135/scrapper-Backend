// server.js
"use strict";

const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./src/config/db");
const scrapeRouter = require("./src/routes/scrape");
const historyRouter = require("./src/routes/history");

const app = express();
const PORT = process.env.PORT || 5000;

// ─── DB Connection ─────────────────────────────
connectDB();

// ─── Middleware ────────────────────────────────
app.use(cors());
app.use(express.json());

// ─── Routes ─────────────────────────────────────
app.use("/api/scrape", scrapeRouter);
app.use("/api/history", historyRouter);

// ─── Health Check ──────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    time: new Date().toISOString(),
  });
});

// ─── 404 Handler ───────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// ─── Start Server ──────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});

"use strict";

const express = require("express");
const ScrapeRun = require("../models/ScrapeRun");

const { scrapeNSWPlanning } = require("../scrapers/nswPlanning");
const { scrapeHounslowBuilding } = require("../scrapers/hounslowBuilding");

const router = express.Router();

// ─────────────────────────────
// SSE helper
// ─────────────────────────────

const send = (res, event, data) => {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
};

// ─────────────────────────────
// COMMON RUNNER
// ─────────────────────────────

const runScraper = async (req, res, task, scraperFn) => {
  const { fromDate, toDate } = req.body || {};

  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  res.flushHeaders();

  const log = (msg, level = "info") => {
    send(res, "log", { msg, level });
  };

  let run;

  try {
    run = await ScrapeRun.create({
      task,
      status: "running",
      startedAt: new Date(),
    });

    send(res, "run_created", { runId: run._id });

    const start = Date.now();

    log(`${task.toUpperCase()} scraping started`);

    const data = await scraperFn(log, { fromDate, toDate });

    log(`${task.toUpperCase()} done: ${data.length}`, "success");

    const duration = Date.now() - start;

    await ScrapeRun.findByIdAndUpdate(run._id, {
      status: "success",
      completedAt: new Date(),
      duration,
      recordCount: data.length,
      results: data,
    });

    send(res, "result", {
      runId: run._id,
      data,
      duration,
    });

    res.end();
  } catch (err) {
    console.error(err);

    if (run) {
      await ScrapeRun.findByIdAndUpdate(run._id, {
        status: "error",
        completedAt: new Date(),
        error: err.message,
      });
    }

    send(res, "error", { message: err.message });
    res.end();
  }
};

// ─────────────────────────────
// NSW ROUTE
// ─────────────────────────────

router.get("/nsw", async (req, res) => {
  await runScraper(req, res, "nsw", async (log) => {
    return await scrapeNSWPlanning(log);
  });
});

// ─────────────────────────────
// HOUNSLOW ROUTE
// ─────────────────────────────

router.post("/hounslow", async (req, res) => {
  await runScraper(req, res, "hounslow", async (log, { fromDate, toDate }) => {
    return await scrapeHounslowBuilding({ fromDate, toDate }, log);
  });
});

// ─────────────────────────────
// COMBINED ROUTE (OPTIONAL)
// ─────────────────────────────

router.post("/all", async (req, res) => {
  const { fromDate, toDate } = req.body || {};

  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  res.flushHeaders();

  const log = (msg, level = "info") => {
    send(res, "log", { msg, level });
  };

  let run;

  try {
    run = await ScrapeRun.create({
      task: "all",
      status: "running",
      startedAt: new Date(),
    });

    send(res, "run_created", { runId: run._id });

    const start = Date.now();

    log("ALL scraping started");

    const nsw = await scrapeNSWPlanning(log);
    const hounslow = await scrapeHounslowBuilding(
      { fromDate, toDate },
      log
    );

    const result = { nsw, hounslow };

    const duration = Date.now() - start;

    await ScrapeRun.findByIdAndUpdate(run._id, {
      status: "success",
      completedAt: new Date(),
      duration,
      recordCount: nsw.length + hounslow.length,
      results: result,
    });

    send(res, "result", {
      runId: run._id,
      data: result,
      duration,
    });

    res.end();
  } catch (err) {
    console.error(err);

    if (run) {
      await ScrapeRun.findByIdAndUpdate(run._id, {
        status: "error",
        completedAt: new Date(),
        error: err.message,
      });
    }

    send(res, "error", { message: err.message });
    res.end();
  }
});

module.exports = router;
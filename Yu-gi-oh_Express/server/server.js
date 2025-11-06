const path = require("path");
const express = require("express");
const cors = require("cors");
const fetch = require("node-fetch");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
require("dotenv").config();

const cardsRouter = require("./routes/cards");
const authRouter = require("./routes/auth");
const meRouter = require("./routes/me");

const app = express();
const PORT = process.env.PORT || 4000;

// Security middleware
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
app.use(express.json());

// Basic rate limiter
const limiter = rateLimit({ windowMs: 60 * 1000, max: 120 });
app.use(limiter);

// API routes
app.use("/api/auth", authRouter);
app.use("/api/cards", cardsRouter);
app.use("/api/me", meRouter);

// Serve static frontend (moved under ../client/public)
const publicPath = path.join(__dirname, "..", "client", "public");
app.use(express.static(publicPath));

// Fallback to index.html for SPA
app.get("*", (req, res) => {
  res.sendFile(path.join(publicPath, "index.html"));
});

app.use(function errorHandler(err, req, res, next) {
  console.error(err && err.stack ? err.stack : err);
  res.status(500).json({ error: "Server error" });
});

app.listen(PORT, () => {
  console.log(`Yu-gi-oh_Express server running on http://localhost:${PORT}`);
});

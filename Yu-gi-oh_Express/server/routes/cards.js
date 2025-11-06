const express = require("express");
const fetch = require("node-fetch");
const Cache = require("../lib/cache");
const router = express.Router();

const API_BASE = "https://db.ygoprodeck.com/api/v7/cardinfo.php";
const cache = new Cache({ ttl: 60 }); // 60 seconds TTL

// GET /api/cards?q=partial+name
router.get("/", async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    const isAll = req.query.all === "1" || req.query.all === "true";
    if (!q && !isAll) {
      return res.status(400).json({
        error:
          "Query param `q` is required (partial card name), or use `all=true` to list all cards.",
      });
    }

    // pagination params (server will slice results)
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const pageSize = Math.max(
      1,
      Math.min(100, parseInt(req.query.pageSize, 10) || 21)
    );

    const cacheKey = `search:${q}`;
    let cached = cache.get(cacheKey);
    let data;
    if (cached) {
      data = cached;
    } else {
      // Use fname for partial matches; if isAll requested, call upstream without fname
      const url = isAll
        ? `${API_BASE}?banlist=tcg`
        : `${API_BASE}?fname=${encodeURIComponent(q)}&banlist=tcg`;
      const r = await fetch(url);
      if (!r.ok) return res.status(502).json({ error: "Upstream API error" });
      data = await r.json();
      cache.set(cacheKey, data);
    }

    // Ensure structure
    const all = data && data.data && Array.isArray(data.data) ? data.data : [];
    const total = all.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const normalizedPage = Math.min(page, totalPages);
    const start = (normalizedPage - 1) * pageSize;
    const end = start + pageSize;
    const pageItems = all.slice(start, end);

    res.json({
      total,
      page: normalizedPage,
      pageSize,
      totalPages,
      data: pageItems,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// GET /api/cards/:id
router.get("/:id", async (req, res) => {
  try {
    const id = req.params.id;
    if (!/^[0-9]+$/.test(id))
      return res.status(400).json({ error: "Invalid id" });

    const cacheKey = `id:${id}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);

    const url = `${API_BASE}?id=${id}`;
    const r = await fetch(url);
    if (!r.ok) return res.status(502).json({ error: "Upstream API error" });
    const data = await r.json();
    cache.set(cacheKey, data);
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// GET /api/cards/:id/image - proxy the primary card image (so the client can request same-origin)
router.get("/:id/image", async (req, res) => {
  try {
    const id = req.params.id;
    if (!/^[0-9]+$/.test(id))
      return res.status(400).json({ error: "Invalid id" });

    const cacheKey = `img:${id}`;
    const cached = cache.get(cacheKey);
    if (cached) {
      res.set("Content-Type", cached.contentType || "image/jpeg");
      return res.send(cached.buffer);
    }

    // First fetch card info to locate image URL
    const infoUrl = `${API_BASE}?id=${id}`;
    const infoRes = await fetch(infoUrl);
    if (!infoRes.ok)
      return res.status(502).json({ error: "Upstream API error" });
    const info = await infoRes.json();
    const card = info && info.data && info.data[0];
    if (!card) return res.status(404).json({ error: "Card not found" });

    const imageUrl =
      (card.card_images &&
        card.card_images[0] &&
        (card.card_images[0].image_url ||
          card.card_images[0].image_url_small)) ||
      null;
    if (!imageUrl)
      return res.status(404).json({ error: "Image not available" });

    const imgRes = await fetch(imageUrl);
    if (!imgRes.ok)
      return res.status(502).json({ error: "Upstream image fetch failed" });

    const contentType =
      imgRes.headers.get("content-type") || "application/octet-stream";
    const buffer = await imgRes.arrayBuffer();
    const buf = Buffer.from(buffer);

    // Cache the binary for a short period
    cache.set(cacheKey, { buffer: buf, contentType });

    res.set("Content-Type", contentType);
    res.send(buf);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;

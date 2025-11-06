const express = require("express");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

// GET /api/me - return the authenticated user's public info
router.get("/", requireAuth, async (req, res) => {
  // req.user is set by requireAuth middleware
  const user = req.user;
  res.json({ user });
});

module.exports = router;

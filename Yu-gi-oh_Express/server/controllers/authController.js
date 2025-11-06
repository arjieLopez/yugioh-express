const jwt = require("jsonwebtoken");
const { validationResult } = require("express-validator");
const userService = require("../services/userService");

const JWT_SECRET = process.env.JWT_SECRET || "change-this-secret";
const JWT_EXPIRES = process.env.JWT_EXPIRES || "7d";

async function signup(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    const { email, password, username } = req.body;
    const user = await userService.register(email, password, username);
    const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES,
    });
    res.json({ token, user: { id: user.id, email: user.email } });
  } catch (err) {
    if (err.message && err.message.includes("registered"))
      return res.status(409).json({ error: err.message });
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    const { email, password } = req.body;
    const user = await userService.authenticate(email, password);
    if (!user) return res.status(401).json({ error: "Invalid credentials" });
    const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES,
    });
    res.json({ token, user });
  } catch (err) {
    next(err);
  }
}

module.exports = { signup, login };

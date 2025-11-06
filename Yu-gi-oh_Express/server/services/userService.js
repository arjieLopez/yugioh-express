const bcrypt = require("bcrypt");
const userModel = require("../models/userModel");

const SALT_ROUNDS = 10;

async function register(email, password, username) {
  const existing = await userModel.findUserByEmail(email);
  if (existing) throw new Error("Email already registered");
  // If username is provided, ensure it's not already taken (if the column exists)
  if (typeof username !== "undefined" && username !== null) {
    const existsName = await userModel.findUserByUsername(username);
    if (existsName) throw new Error("Username already registered");
  }
  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await userModel.createUser(email, hash, username);
  return user;
}

async function authenticate(email, password) {
  const user = await userModel.findUserByEmail(email);
  if (!user) return null;
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return null;
  return { id: user.id, email: user.email };
}

module.exports = { register, authenticate };

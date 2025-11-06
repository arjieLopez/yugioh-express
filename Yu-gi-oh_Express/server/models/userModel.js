const db = require("../db");

async function createUser(email, passwordHash, username) {
  // Some DBs may have a username column; include it if provided.
  const cols = ["email", "password_hash"];
  const vals = [email, passwordHash];
  let placeholders = "?, ?";
  if (typeof username !== "undefined") {
    cols.push("username");
    vals.push(username);
    placeholders += ", ?";
  }
  const sql = `INSERT INTO users (${cols.join(", ")}) VALUES (${placeholders})`;
  const [result] = await db.execute(sql, vals);
  return { id: result.insertId, email, username };
}

async function findUserByEmail(email) {
  const [rows] = await db.execute(
    "SELECT id, email, password_hash, username FROM users WHERE email = ?",
    [email]
  );
  return rows[0] || null;
}

async function findUserByUsername(username) {
  if (typeof username === "undefined" || username === null) return null;
  try {
    const [rows] = await db.execute(
      "SELECT id, username FROM users WHERE username = ?",
      [username]
    );
    return rows[0] || null;
  } catch (e) {
    // If the users table doesn't have a username column, queries will fail — treat as not found.
    return null;
  }
}

async function findUserById(id) {
  const [rows] = await db.execute("SELECT id, email FROM users WHERE id = ?", [
    id,
  ]);
  return rows[0] || null;
}

module.exports = {
  createUser,
  findUserByEmail,
  findUserById,
  findUserByUsername,
};

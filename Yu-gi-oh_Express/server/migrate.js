const fs = require("fs");
const path = require("path");
const db = require("./db");

async function run() {
  try {
    // migrations moved under server/data/migrations
    const migDir = path.join(__dirname, "data", "migrations");
    const files = fs
      .readdirSync(migDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();
    for (const file of files) {
      const sql = fs.readFileSync(path.join(migDir, file), "utf8");
      const stmts = sql
        .split(/;\s*\n/)
        .map((s) => s.trim())
        .filter(
          (s) =>
            s &&
            !s.startsWith("--") &&
            !s.startsWith("/*") &&
            !s.startsWith("#")
        );
      for (const s of stmts) {
        try {
          await db.execute(s);
        } catch (e) {
          // Ignore idempotent errors like "Duplicate column name" or "already exists"
          const msg = e && e.message ? e.message.toLowerCase() : "";
          if (
            msg.includes("duplicate column") ||
            msg.includes("already exists") ||
            msg.includes("duplicate key") ||
            msg.includes("duplicate entry")
          ) {
            console.warn("Migration warning (skipping):", e.message);
            continue;
          }
          throw e;
        }
      }
    }
    console.log("Migrations applied");
    process.exit(0);
  } catch (err) {
    console.error("Migration error", err);
    process.exit(1);
  }
}

run();

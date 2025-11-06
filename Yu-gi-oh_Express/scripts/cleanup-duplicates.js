const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

// mapping from old root path to new path (relative to project root)
const mappings = [
  // public files -> client/public
  { from: "public", to: "client/public" },
  // src subdirs -> server
  {
    from: path.join("src", "controllers"),
    to: path.join("server", "controllers"),
  },
  {
    from: path.join("src", "middleware"),
    to: path.join("server", "middleware"),
  },
  { from: path.join("src", "models"), to: path.join("server", "models") },
  { from: path.join("src", "routes"), to: path.join("server", "routes") },
  { from: path.join("src", "services"), to: path.join("server", "services") },
  { from: path.join("src", "test"), to: path.join("server", "test") },
  { from: path.join("src", "db.js"), to: path.join("server", "db.js") },
  {
    from: path.join("src", "migrate.js"),
    to: path.join("server", "migrate.js"),
  },
  // lib
  { from: path.join("lib"), to: path.join("server", "lib") },
  // routes
  { from: path.join("routes"), to: path.join("server", "routes") },
  // migrations
  {
    from: path.join("migrations"),
    to: path.join("server", "data", "migrations"),
  },
  // root server.js
  { from: "server.js", to: path.join("server", "server.js") },
];

async function removeIfDuplicate(oldPath, newPath) {
  const absOld = path.join(root, oldPath);
  const absNew = path.join(root, newPath);
  try {
    if (!fs.existsSync(absOld)) return;
    // If new path exists, remove old
    if (fs.existsSync(absNew)) {
      const stat = fs.lstatSync(absOld);
      if (stat.isDirectory()) {
        console.log(`Removing directory: ${absOld}`);
        await fs.promises.rm(absOld, { recursive: true, force: true });
      } else {
        console.log(`Removing file: ${absOld}`);
        await fs.promises.unlink(absOld);
      }
    } else {
      console.log(
        `Skipping ${absOld} — no corresponding new path at ${absNew}`
      );
    }
  } catch (err) {
    console.error("Failed to remove", absOld, err);
  }
}

(async function main() {
  console.log("Cleaning duplicate files (root -> new locations)...");
  for (const m of mappings) {
    await removeIfDuplicate(m.from, m.to);
  }
  console.log("Done. You may want to inspect the repo and commit the changes.");
})();

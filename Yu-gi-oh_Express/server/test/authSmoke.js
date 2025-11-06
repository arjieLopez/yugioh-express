const fetch = require("node-fetch");

async function run() {
  const base = process.env.BASE_URL || "http://localhost:4000";
  const email = `smoke${Date.now()}@example.com`;
  const username = "smokeuser" + Date.now();
  const password = "Secret123";
  try {
    console.log("Signing up:", email);
    const su = await fetch(`${base}/api/auth/signup`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username, email, password }),
    });
    const suBody = await su.text();
    console.log("Signup status", su.status);
    console.log("Signup body", suBody);

    console.log("Logging in...");
    const li = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const liBody = await li.text();
    console.log("Login status", li.status);
    console.log("Login body", liBody);
  } catch (err) {
    console.error("Error during smoke test:", err);
    process.exit(2);
  }
}

run();

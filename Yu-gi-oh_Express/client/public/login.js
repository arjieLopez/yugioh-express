const form = document.getElementById("login");
const msg = document.getElementById("msg");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  msg.textContent = "";
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  const btn = document.getElementById("submit");
  btn.setAttribute("disabled", "");
  const origText = btn.textContent;
  btn.textContent = "Signing in…";

  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg =
        data.error ||
        (data.errors && data.errors.map((e) => e.msg).join(", ")) ||
        "Login failed";
      msg.className = "form-msg error";
      msg.textContent = errMsg;
      return;
    }
    if (data && data.token) {
      try {
        localStorage.setItem("token", data.token);
      } catch (e) {}
    }
    msg.className = "form-msg success";
    msg.textContent = "Login successful — redirecting...";
    setTimeout(() => {
      window.location.href = "/";
    }, 600);
  } catch (err) {
    msg.className = "form-msg error";
    msg.textContent = err.message || "Network error";
  } finally {
    btn.removeAttribute("disabled");
    btn.textContent = origText;
  }
});

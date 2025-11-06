const form = document.getElementById("signup");
const msg = document.getElementById("msg");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  msg.textContent = "";
  const username = document.getElementById("username").value.trim();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  const btn = document.getElementById("submit");
  // disable while submitting
  btn.setAttribute("disabled", "");
  const origText = btn.textContent;
  btn.textContent = "Signing up…";

  try {
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg =
        data.error ||
        (data.errors && data.errors.map((e) => e.msg).join(", ")) ||
        "Signup failed";
      msg.className = "form-msg error";
      msg.textContent = errMsg;
      return;
    }
    // success
    if (data && data.token) {
      try {
        localStorage.setItem("token", data.token);
      } catch (e) {}
    }
    msg.className = "form-msg success";
    msg.textContent = "Signup successful — redirecting...";
    setTimeout(() => {
      window.location.href = "/";
    }, 700);
  } catch (err) {
    msg.className = "form-msg error";
    msg.textContent = err.message || "Network error";
  } finally {
    btn.removeAttribute("disabled");
    btn.textContent = origText;
  }
});

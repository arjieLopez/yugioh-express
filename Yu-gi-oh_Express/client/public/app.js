const $ = (sel) => document.querySelector(sel);
const results = $("#results");
const qInput = $("#q");
const btn = $("#searchBtn");
const modal = $("#modal");
const closeBtn = $("#close");
const cardDetail = $("#cardDetail");
const pagination = $("#pagination");
const authBox = $("#auth");

async function updateAuthUI() {
  if (!authBox) return;
  const token = localStorage.getItem("token");
  // default links
  authBox.innerHTML = `<a href="/signup.html" id="signupLink">Sign up</a><a href="/login.html" id="loginLink">Log in</a>`;
  if (!token) return;
  try {
    const res = await fetch("/api/me", {
      headers: { Authorization: "Bearer " + token },
    });
    if (!res.ok) {
      // invalid token — clear it
      try {
        localStorage.removeItem("token");
      } catch (e) {}
      return;
    }
    const data = await res.json();
    const user = data.user;
    authBox.innerHTML = `
      <span class="user">${user.email || user.username || "User"}</span>
      <button class="logout">Logout</button>
    `;
    const btnLogout = authBox.querySelector("button.logout");
    btnLogout &&
      btnLogout.addEventListener("click", () => {
        try {
          localStorage.removeItem("token");
        } catch (e) {}
        updateAuthUI();
      });
  } catch (e) {
    // network or other error — leave links
    console.error("Auth check failed", e);
  }
}

let currentQuery = "";
let currentPage = 1;
const pageSize = 21;
let totalPages = 1;
let debounceTimer = null;

function setLoading(on) {
  if (on) {
    results.innerHTML =
      '<div style="grid-column:1/-1"><div class="spinner" aria-hidden="true"></div></div>';
    btn.setAttribute("disabled", "");
  } else {
    btn.removeAttribute("disabled");
  }
}

async function search(q, page = 1) {
  currentQuery = q;
  currentPage = page;
  // If q is empty, request all cards (server-side will paginate). This shows cards when user searches with empty input.
  const fetchAll = !q;

  setLoading(true);
  try {
    const base = "/api/cards";
    const qs = fetchAll
      ? `?all=true&page=${page}&pageSize=${pageSize}`
      : `?q=${encodeURIComponent(q)}&page=${page}&pageSize=${pageSize}`;
    const res = await fetch(base + qs);
    if (!res.ok) {
      // Try to parse a helpful error message from the server
      let errMsg = res.statusText || "Search failed";
      try {
        const errBody = await res.json();
        errMsg =
          errBody.error ||
          (errBody.errors && errBody.errors.map((e) => e.msg).join(", ")) ||
          errMsg;
      } catch (e) {
        // ignore parse errors
      }
      // Friendly UI messages for common upstream problems
      // Show a neutral, non-error-looking message for upstream failures
      // so the UI doesn't look like something the user did wrong.
      if (fetchAll) {
        results.innerHTML = `
          <div class="no-results">
            <div>No cards available right now.</div>
            <div style="margin-top:8px;color:var(--muted)">Please try again in a moment.</div>
            <div style="margin-top:12px"><button class="retry-btn">Retry</button></div>
          </div>`;
        const retry = results.querySelector(".retry-btn");
        retry && retry.addEventListener("click", () => search("", currentPage));
      } else {
        results.innerHTML = `<p class="no-results">No cards found for "${q}". Try a broader term or check spelling. If you think this card should exist, try again in a moment.</p>`;
      }
      pagination.innerHTML = "";
      setLoading(false);
      return;
    }
    const payload = await res.json();
    const items = payload.data || [];
    totalPages = payload.totalPages || 1;

    if (!items || items.length === 0) {
      if (fetchAll) {
        results.innerHTML = `
          <div class="no-results">
            <div>No cards available right now.</div>
            <div style="margin-top:8px;color:var(--muted)">Please try again in a moment.</div>
            <div style="margin-top:12px"><button class="retry-btn">Retry</button></div>
          </div>`;
        const retry = results.querySelector(".retry-btn");
        retry && retry.addEventListener("click", () => search("", currentPage));
      } else {
        results.innerHTML = `<p class="no-results">No cards found for "${q}". Try a broader term or check spelling.</p>`;
      }
      pagination.innerHTML = "";
      return;
    }
    renderGrid(items);
    renderPagination(payload.page, payload.totalPages);
  } catch (err) {
    console.error("Search error", err);
    // Show friendlier messages depending on context
    if (fetchAll) {
      results.innerHTML = `
        <div class="no-results">
          <div>Unable to load cards right now.</div>
          <div style="margin-top:8px;color:var(--muted)">Please check your connection or try again in a moment.</div>
          <div style="margin-top:12px"><button class="retry-btn">Retry</button></div>
        </div>`;
      const retry = results.querySelector(".retry-btn");
      retry && retry.addEventListener("click", () => search("", currentPage));
    } else if (!navigator.onLine) {
      results.innerHTML = `<p style="grid-column:1/-1;color:#ffb4b4">You're offline — check your network connection and try again.</p>`;
    } else if (currentQuery) {
      results.innerHTML = `<p style="grid-column:1/-1;color:#ffb4b4">Unable to fetch results for "${currentQuery}". Try a different spelling or search term, or try again later.</p>`;
    } else {
      results.innerHTML = `<p style="grid-column:1/-1;color:#ffb4b4">Unexpected error. Please try again later.</p>`;
    }
    pagination.innerHTML = "";
  } finally {
    setLoading(false);
  }
}

function renderGrid(cards) {
  results.innerHTML = "";
  cards.forEach((c) => {
    const el = document.createElement("div");
    el.className = "card";
    // Use same-origin image proxy to avoid mixed-content / CORS issues
    el.innerHTML = `
      <img src="/api/cards/${c.id}/image" onerror="this.src='${
      c.card_images?.[0]?.image_url_small || c.card_images?.[0]?.image_url || ""
    }'" alt="${c.name}" />
      <h3>${c.name}</h3>
      <p>${c.type || ""}</p>
    `;
    el.addEventListener("click", () => showDetail(c.id));
    results.appendChild(el);
  });
}

function renderPagination(page, total) {
  pagination.innerHTML = "";
  if (total <= 1) return;

  const makeBtn = (label, p, opts = {}) => {
    const b = document.createElement("button");
    b.className = "page-btn";
    if (opts.active) b.classList.add("active");
    if (opts.disabled) b.setAttribute("disabled", "");
    b.textContent = label;
    b.addEventListener("click", () => search(currentQuery, p));
    return b;
  };

  // Prev
  pagination.appendChild(
    makeBtn("Prev", Math.max(1, page - 1), { disabled: page === 1 })
  );

  // show window of pages
  const maxButtons = 7;
  let start = Math.max(1, page - Math.floor(maxButtons / 2));
  let end = Math.min(total, start + maxButtons - 1);
  if (end - start < maxButtons - 1) {
    start = Math.max(1, end - maxButtons + 1);
  }

  if (start > 1) {
    pagination.appendChild(makeBtn("1", 1));
    if (start > 2) {
      const dots = document.createElement("span");
      dots.style.padding = "6px 8px";
      dots.textContent = "…";
      pagination.appendChild(dots);
    }
  }

  for (let p = start; p <= end; p++) {
    pagination.appendChild(makeBtn(String(p), p, { active: p === page }));
  }

  if (end < total) {
    if (end < total - 1) {
      const dots = document.createElement("span");
      dots.style.padding = "6px 8px";
      dots.textContent = "…";
      pagination.appendChild(dots);
    }
    pagination.appendChild(makeBtn(String(total), total));
  }

  // Next
  pagination.appendChild(
    makeBtn("Next", Math.min(total, page + 1), { disabled: page === total })
  );
}

async function showDetail(id) {
  try {
    cardDetail.innerHTML = "Loading…";
    modal.classList.remove("hidden");
    const res = await fetch(`/api/cards/${id}`);
    if (!res.ok) throw new Error("Failed to load card");
    const data = await res.json();
    const c = data.data && data.data[0];
    if (!c) {
      cardDetail.innerHTML = "<p>No details found</p>";
      return;
    }
    cardDetail.innerHTML = `
      <img src="/api/cards/${c.id}/image" onerror="this.src='${
      c.card_images?.[0]?.image_url || ""
    }'" alt="${c.name}" />
      <h2>${c.name}</h2>
      <p><strong>Type:</strong> ${c.type || ""}</p>
      <p><strong>ATK/DEF:</strong> ${c.atk ?? "-"} / ${c.def ?? "-"}</p>
      <p><strong>Attribute / Race:</strong> ${c.attribute || "-"} / ${
      c.race || "-"
    }</p>
      <div style="clear:both"></div>
      <div style="margin-top:12px">${c.desc || ""}</div>
    `;
  } catch (err) {
    cardDetail.innerHTML = `<p>Error: ${err.message}</p>`;
  }
}

btn.addEventListener("click", () => {
  const q = qInput.value.trim();
  if (!q) return;
  search(q, 1);
});

qInput.addEventListener("keyup", (e) => {
  if (e.key === "Enter") return btn.click();
  // debounce real-time search
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    const q = qInput.value.trim();
    search(q, 1);
  }, 400);
});

closeBtn &&
  closeBtn.addEventListener("click", () => modal.classList.add("hidden"));

// Small UX: prefill example
document.addEventListener("DOMContentLoaded", () => {
  // Initialize auth UI, then display the first page of cards (first 21) by running an initial empty search.
  updateAuthUI().then(() => {
    // show first page of cards (empty query -> all=true on the server)
    search("", 1);
  });
});

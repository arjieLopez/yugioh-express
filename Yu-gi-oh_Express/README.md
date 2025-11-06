# Yu-gi-oh_Express

Simple Express proxy + frontend that searches the YGOPRODeck API and shows card results.

---

This repository has been reorganized into a client/server layout. It contains a small Express server that proxies YGOPRODeck card search APIs and a static frontend.

Repository layout

```
# Yu-gi-oh_Express

This repository has been reorganized into a client/server layout. It contains a small Express server that proxies YGOPRODeck card search APIs and a static frontend.

Repository layout

```

Yu-gi-oh_Express/
├── client/
│ ├── public/ # static frontend (index.html, app.js, login/signup pages, style)
│ └── package.json # optional helper for serving the static site
├── server/
│ ├── routes/ # API routes (cards, auth, me)
│ ├── controllers/ # request handlers
│ ├── models/ # DB access
│ ├── services/ # business logic
│ ├── lib/ # helpers (cache)
│ ├── data/
│ │ └── migrations/ # SQL migration files
│ ├── server.js # server entrypoint
│ └── package.json # server dependencies & scripts
└── package.json # original root manifest (kept for compatibility)

````

Quick start (Windows / PowerShell)

1. Server dependencies

  Open a PowerShell terminal and install server dependencies then start the server:

  ```powershell
  cd C:\laragon\www\yugioh-express\Yu-gi-oh_Express\server
  npm install
  npm run dev   # uses nodemon, or `npm start` to run once
````

The server serves the static frontend from `../client/public` and listens on the port configured in `PORT` (default 4000).

2. Database / migrations

The auth endpoints use MySQL (mysql2). Create a `.env` file in the `server/` folder with your database credentials, for example:

```text
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=        # your mysql password (empty if none)
MYSQL_DATABASE=yugioh_deck_db
JWT_SECRET=change-this-secret
PORT=4000
```

Apply migrations to create the `users` table:

```powershell
cd C:\laragon\www\yugioh-express\Yu-gi-oh_Express\server
node migrate.js
```

3. Open the app

After the server is running, open http://localhost:4000 in your browser.

Frontend-only developer flow

- The static site is in `client/public`. You can serve it locally with a static server (the repo includes a tiny `client/package.json` referencing `serve`):

```powershell
cd client
npm install
npm start    # runs `serve public` if you choose to install
```

Notes & utilities

- The in-memory cache used by the cards API has a TTL of 60s and lives in `server/lib/cache.js`.
- A cleanup helper was added to remove duplicate files after the restructure: run from repo root:

```powershell
npm run cleanup
```

- A smoke test script is in `server/test/authSmoke.js` for quick signup/login checks. Make sure the server and DB are running/configured before running it.

Troubleshooting

- If signup/login fail, check that MySQL is running and that `server/.env` contains correct credentials. Run `node migrate.js` to ensure the `users` table exists.
- The server logs helpful stack traces on DB errors — inspect the terminal where `server.js` is running.

Next steps

- If you want offline frontend development without a DB, I can add a `DB_DISABLED=true` fallback mode that returns mock auth responses (useful for UI work).
- If you'd like, I can update this README further with contribution instructions or CI steps.

Enjoy!

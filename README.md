# Ladder: DSA practice platform

Two separate apps that you deploy separately.

```
frontend/   React + Vite website (static files). Python and JavaScript run inside the browser.
backend/    Node.js + Express API. Stores users, assignments and submissions in MongoDB.
legacy/     The first version of the site. Not used. You can delete it.
```

## Run it on your computer

You need Node.js 20.19 or newer, and MongoDB running locally (or a MongoDB Atlas connection string).

```bash
# terminal 1: the backend  (http://localhost:4000)
cd backend
npm install
SEED_DEMO=1 npm run dev        # SEED_DEMO=1 creates a demo batch and students on an empty database; leave it out for a clean start

# terminal 2: the website  (http://localhost:5173)
cd frontend
npm install
npm run dev
```

In development the website forwards `/api` to `http://localhost:4000`, so you do not need any CORS or URL settings.
With `SEED_DEMO=1` the demo logins are `admin@ladder.dev / admin123` and `aarav@ladder.dev / student123`. Never use `SEED_DEMO` in production.

## Deploy

Deploy the backend first, because the frontend needs its address.

### 1. Backend (any Node host: Render, Railway, Fly.io, a VPS)

| Setting | Value |
|---|---|
| Root directory | `backend` |
| Build command | `npm install && npm run build` |
| Start command | `npm start` |
| Health check path | `/health` |

Environment variables (see `backend/.env.example`):

| Variable | |
|---|---|
| `MONGODB_URI` | **Required.** Your MongoDB Atlas connection string. |
| `MONGODB_DB` | Database name. Default `dsa_ladder`. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The first admin, created only when the database is empty. Password at least 8 characters. Without `ADMIN_PASSWORD` a random one is printed once in the log. |
| `CORS_ORIGIN` | **Required.** The website's address, e.g. `https://ladder.example.com`. Comma separated; `https://*.vercel.app` patterns work. |
| `NODE_ENV` | `production` |
| `PORT` | Set by most hosts. Default 4000. |

### 2. Frontend (any static host: Vercel, Netlify, Cloudflare Pages, GitHub Pages, S3)

| Setting | Value |
|---|---|
| Root directory | `frontend` |
| Build command | `npm install && npm run build` |
| Output directory | `dist` |
| Environment variable | `VITE_API_URL` = the backend's address, no trailing slash, e.g. `https://ladder-api.onrender.com` |

The site uses hash routes (`/#/login`), so no redirect or rewrite rules are needed on the static host.

### 3. Finish

1. Put the frontend's final address into the backend's `CORS_ORIGIN` and redeploy the backend.
2. Open the frontend and sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
3. Create a batch, add students (the credentials dialog shows each password once), then create assignments.

### Admin forgot the password

Run this where the backend runs (a shell on the host, or locally with the same `MONGODB_URI`):

```bash
cd backend && npm run build && npm run reset-password -- you@example.com "a new long password"
```

Students reset their own password from the sign-in page: they ask, the admin generates a one-time code under Batches & students, and the student enters it.

## Good to know

- Students need internet the first time they run Python (the runtime loads from the jsDelivr CDN).
- Pasting from outside the editor is blocked in assignments. It is a deterrent, not a lock.
- Failed sign-ins are rate limited, sessions last 30 days, passwords are stored hashed (scrypt).

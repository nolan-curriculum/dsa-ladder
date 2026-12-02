// The backend: an Express API in front of MongoDB. It does not serve the website; the frontend is deployed on its own.
//   npm run build && npm start
// Settings (environment variables): see .env.example
import "./env.js";
import express, { type NextFunction, type Request, type Response } from "express";
import { apiRouter, warmUp } from "./api.js";

const PORT = Number(process.env.PORT) || 4000;
const PRODUCTION = process.env.NODE_ENV === "production";

// ───────── CORS: which websites may call this API from a browser
// CORS_ORIGIN is a comma-separated list, for example  https://ladder.example.com,https://*.vercel.app   (a * matches one name part)
const allowedOrigins = (process.env.CORS_ORIGIN ?? (PRODUCTION ? "" : "http://localhost:5173,http://127.0.0.1:5173")).split(",").map((x) => x.trim().replace(/\/+$/, "")).filter(Boolean);
const matchers = allowedOrigins.map((o) => new RegExp("^" + o.split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join("[^/.]+") + "$", "i"));
const originAllowed = (origin: string) => matchers.some((m) => m.test(origin));

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);   // behind a host's proxy (Render, Railway, Fly...), so request.ip is the visitor's address

app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  const origin = req.headers.origin;
  if (origin && originAllowed(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.setHeader("Access-Control-Max-Age", "86400");
  }
  if (req.method === "OPTIONS") { res.sendStatus(origin && !originAllowed(origin) ? 403 : 204); return; }   // the browser's permission check before a real request
  next();
});

app.get("/", (_req, res) => { res.json({ name: "ladder-backend", status: "ok" }); });
app.get("/health", (_req, res) => { res.json({ ok: true }); });   // for the host's health check

// LeetCode's GraphQL endpoint sends no CORS headers, so the website asks this server to make the call for it.
app.post("/lc-api", express.raw({ type: () => true, limit: "1mb" }), async (req, res) => {
  try {
    const r = await fetch("https://leetcode.com/graphql", { method: "POST", headers: { "Content-Type": "application/json", Referer: "https://leetcode.com", Origin: "https://leetcode.com" }, body: new Uint8Array(req.body as Buffer) });
    res.status(r.status).type(r.headers.get("content-type") ?? "application/json").send(Buffer.from(await r.arrayBuffer()));
  } catch { res.status(502).json({ error: "Could not reach LeetCode" }); }
});

app.use(apiRouter);   // /api/*  (JSON in, JSON out)
app.use((_req, res) => { res.status(404).json({ error: "Not found" }); });

app.listen(PORT, () => {
  console.log(`Ladder backend is running on port ${PORT}`);
  console.log(allowedOrigins.length ? `[cors] allowed websites: ${allowedOrigins.join(", ")}` : "[cors] CORS_ORIGIN is not set: a website on another address (your frontend) will be blocked by the browser.");
  void warmUp();
});

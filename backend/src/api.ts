// The portal API: an Express router that stores everything in MongoDB. src/start.ts mounts it on the server.
// Defaults to the local server; override with MONGODB_URI / MONGODB_DB.
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import express, { type NextFunction, type Request, type Response } from "express";
import { MongoClient, MongoServerError, type Db } from "mongodb";

type Role = "admin" | "student";
interface User { id: string; role: Role; name: string; email: string; salt: string; hash: string; batchId: string | null; createdAt: number }
interface Batch { id: string; name: string; createdAt: number }
interface Assignment { id: string; batchId: string; title: string; instructions: string; startAt?: number | null; dueAt: number | null; problemIds: string[]; createdAt: number }
interface Submission {
  id: string; assignmentId: string; problemId: string; studentId: string;
  lang: "python" | "javascript"; code: string;
  passed: number | null; total: number | null; error: string | null;   // null/null = no tests for this problem (manual review)
  attempts: number; submittedAt: number; firstSubmittedAt: number; late: boolean;
  grade: number | null; feedback: string; reviewedAt: number | null;
}
interface DB { users: User[]; batches: Batch[]; assignments: Assignment[]; submissions: Submission[]; sessions: Record<string, { userId: string; at: number }> }

const MONGO_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017";
const MONGO_DB = process.env.MONGODB_DB || "dsa_ladder";
const uid = (p: string) => p + "_" + randomBytes(5).toString("hex");

function hashPw(pw: string, salt = randomBytes(16).toString("hex")) {
  return { salt, hash: scryptSync(pw, salt, 32).toString("hex") };
}
function checkPw(pw: string, u: User) {
  const a = Buffer.from(scryptSync(pw, u.salt, 32).toString("hex")), b = Buffer.from(u.hash);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Demo data (a batch, four students, one assignment). Only for local trials: start the server with SEED_DEMO=1. Never used in production. */
function seedDemo(): DB {
  const now = Date.now();
  const spw = process.env.STUDENT_PASSWORD?.trim() || "student123";
  const batch: Batch = { id: "b_demo", name: "Demo Batch · 2026", createdAt: now };
  const mk = (role: Role, name: string, email: string, pw: string, batchId: string | null): User => ({ id: uid("u"), role, name, email, ...hashPw(pw), batchId, createdAt: now });
  const users = [
    mk("admin", "Admin", (process.env.ADMIN_EMAIL || "admin@ladder.dev").trim().toLowerCase(), process.env.ADMIN_PASSWORD?.trim() || "admin123", null),
    mk("student", "Aarav Sharma", (process.env.STUDENT_EMAIL || "aarav@ladder.dev").trim().toLowerCase(), spw, batch.id),
    mk("student", "Diya Patel", "diya@ladder.dev", spw, batch.id),
    mk("student", "Kabir Singh", "kabir@ladder.dev", spw, batch.id),
    mk("student", "Meera Iyer", "meera@ladder.dev", spw, batch.id),
  ];
  const assignment: Assignment = {
    id: "a_demo", batchId: batch.id, title: "Linked List · Week 1",
    instructions: "Solve these in order. Run the tests until every case passes, then press Submit. You can resubmit as many times as you like before the deadline; the latest submission is what gets reviewed.",
    dueAt: now + 7 * 86400000,
    problemIds: ["linked-list/traversal-in-linked-list", "linked-list/deletion-in-linked-list", "linked-list/reverse-linked-list"],
    createdAt: now,
  };
  return { users, batches: [batch], assignments: [assignment], submissions: [], sessions: {} };
}

/**
 * What a brand-new database starts with: one admin account and nothing else.
 * The login comes from ADMIN_EMAIL and ADMIN_PASSWORD; without ADMIN_PASSWORD a random one is created and printed once in the server log.
 */
function firstAdmin(): { db: DB; generated: { email: string; password: string } | null } {
  const email = (process.env.ADMIN_EMAIL || "admin@ladder.dev").trim().toLowerCase();
  let password = process.env.ADMIN_PASSWORD?.trim() || "", generated = false;
  if (password && password.length < 8) throw new ConfigError("ADMIN_PASSWORD must be at least 8 characters");
  if (!password) { password = Array.from(randomBytes(14), (b) => "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 56]).join(""); generated = true; }
  const admin: User = { id: "u_admin", role: "admin", name: "Admin", email, ...hashPw(password), batchId: null, createdAt: Date.now() };
  return { db: { users: [admin], batches: [], assignments: [], submissions: [], sessions: {} }, generated: generated ? { email, password } : null };
}

// ───────── database
// Every document uses its app id as _id. Nothing is cached in memory, so several servers can share one database.
type Doc<T> = T & { _id: string };
type Session = { userId: string; at: number };
/** One document per student (its _id is the user id). `salt`/`hash` exist only after an admin issues a code. */
type Reset = { email: string; requestedAt: number; salt?: string; hash?: string; expiresAt?: number; attempts: number };
type Progress = { data: Record<string, unknown>; updatedAt: number };
const cols = (db: Db) => ({
  users: db.collection<Doc<User>>("users"),
  batches: db.collection<Doc<Batch>>("batches"),
  assignments: db.collection<Doc<Assignment>>("assignments"),
  submissions: db.collection<Doc<Submission>>("submissions"),
  sessions: db.collection<Doc<Session>>("sessions"),
  progress: db.collection<Doc<Progress>>("progress"),
  resets: db.collection<Doc<Reset>>("resets"),
  meta: db.collection<Doc<{ at: number; source: string }>>("meta"),
});
type Cols = ReturnType<typeof cols>;
const HIDE = { projection: { _id: 0 } } as const;

/** First start only. Upserts that never overwrite, so it is safe to repeat or to race with a second server. */
async function importOnce(c: Cols) {
  if (await c.meta.findOne({ _id: "initialised" })) return;
  let src: DB, source: string, generated: { email: string; password: string } | null = null;
  if (process.env.SEED_DEMO === "1") { src = seedDemo(); source = "demo seed"; }
  else { const f = firstAdmin(); src = f.db; generated = f.generated; source = "first admin"; }
  const put = async (col: keyof Cols, docs: { _id: string }[]) => {
    for (const { _id, ...rest } of docs) await (c[col] as unknown as Cols["meta"]).updateOne({ _id }, { $setOnInsert: rest as never }, { upsert: true });
  };
  const withId = <T extends { id: string }>(a: T[]) => a.map((x) => ({ ...x, _id: x.id }));
  await put("users", withId(src.users));
  await put("batches", withId(src.batches));
  await put("assignments", withId(src.assignments));
  await put("submissions", withId(src.submissions));
  await put("sessions", Object.entries(src.sessions).map(([_id, v]) => ({ _id, ...v })));
  await c.meta.updateOne({ _id: "initialised" }, { $setOnInsert: { at: Date.now(), source } }, { upsert: true });
  // print the generated password only if this server is the one that created the account (another server may have started at the same time)
  if (generated) {
    const mine = await c.users.findOne({ _id: "u_admin" });
    if (mine && src.users[0].hash === mine.hash) console.log(`\n[api] First start: admin account created.\n       email:    ${generated.email}\n       password: ${generated.password}\n       This is shown once. Sign in, then change it with: npm run reset-password -- ${generated.email} "<new password>"\n`);
  } else if (source === "first admin") console.log(`[api] First start: admin account created for ${src.users[0].email}.`);
}

let client: MongoClient | null = null;
let ready: Promise<Cols> | null = null;
function connect(): Promise<Cols> {
  return (ready ??= (async () => {
    client = new MongoClient(MONGO_URI, { serverSelectionTimeoutMS: 4000, ignoreUndefined: true });
    await client.connect();
    const c = cols(client.db(MONGO_DB));
    await c.users.createIndex({ email: 1 }, { unique: true });
    await c.submissions.createIndex({ assignmentId: 1, problemId: 1, studentId: 1 }, { unique: true });
    await c.sessions.createIndex({ userId: 1 });
    await c.resets.createIndex({ requestedAt: 1 });
    await importOnce(c);
    console.log(`[api] MongoDB connected: database "${MONGO_DB}"`);
    return c;
  })().catch((e) => { ready = null; void client?.close(); throw e; })); // retry on the next request
}

/** A wrong setting (not a database outage): the server should stop and say so. */
class ConfigError extends Error {}
class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }
const bad = (m: string) => new HttpError(400, m);

const pub = (u: User) => ({ id: u.id, role: u.role, name: u.name, email: u.email, batchId: u.batchId });
const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const bearer = (req: Request) => { const h = req.headers.authorization || ""; return h.startsWith("Bearer ") ? h.slice(7) : ""; };
const SESSION_DAYS = 30;
async function authed(db: Cols, token: string): Promise<User | null> {
  const s = token ? await db.sessions.findOne({ _id: token }) : null;
  if (s && Date.now() - s.at > SESSION_DAYS * 86400000) { await db.sessions.deleteOne({ _id: token }); return null; }   // signed in too long ago
  return s ? db.users.findOne({ id: s.userId }, HIDE) : null;
}

type Ctx = { db: Cols; user: User; token: string; ip: string; body: Record<string, unknown>; params: string[]; query: URLSearchParams };
type Handler = (c: Ctx) => unknown;
type Verb = "get" | "post" | "put" | "patch" | "delete";

const router = express.Router();
router.use("/api", (_req, res, next) => { res.setHeader("Cache-Control", "no-store"); next(); });
router.use("/api/progress", express.json({ limit: "5mb" }));   // saved code and notes can be large
router.use("/api", express.json({ limit: "1mb" }));
const PUBLIC_PATHS = new Set(["/api/login", "/api/forgot", "/api/reset"]);

/** Registers one endpoint: connects to Mongo, checks the sign-in and role, then runs the handler and sends its result as JSON. */
function route(method: string, path: string, role: Role | "any", fn: Handler) {
  router[method.toLowerCase() as Verb](path, (req: Request, res: Response, next: NextFunction) => {
    (async () => {
      const db = await connect().catch((e) => { console.error("[api] MongoDB:", e); throw new HttpError(503, "Database unavailable. Is MongoDB running?"); });
      const token = bearer(req);
      let user: User | null = null;
      if (!PUBLIC_PATHS.has(path)) {
        user = await authed(db, token);
        if (!user) throw new HttpError(401, "Please sign in");
        if (role !== "any" && user.role !== role) throw new HttpError(403, "Not allowed");
      }
      const body = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? (req.body as Record<string, unknown>) : {};
      const params = Object.values(req.params).map(String);
      res.json(await fn({ db, user: user as User, token, ip: req.ip ?? "unknown", body, params, query: new URL(req.originalUrl, "http://x").searchParams }));
    })().catch(next);
  });
}

// ───────── helpers
type Window = "scheduled" | "open" | "closed";
const windowOf = (a: Assignment, now = Date.now()): Window => (a.startAt && now < a.startAt ? "scheduled" : a.dueAt !== null && now >= a.dueAt ? "closed" : "open");
const requireOpen = (a: Assignment) => {
  const w = windowOf(a);
  if (w === "scheduled") throw new HttpError(403, "This assignment hasn't opened yet");
  if (w === "closed") throw new HttpError(403, "This assignment is closed");
};
const randomPassword = () => { const a = "abcdefghjkmnpqrstuvwxyz23456789"; return Array.from(randomBytes(8), (b) => a[b % a.length]).join(""); };
const subView = (s: Submission, withCode: boolean) => ({ ...s, code: withCode ? s.code : undefined });
const studentsOf = (db: Cols, batchId: string) => db.users.find({ role: "student", batchId }, HIDE).toArray();
const batchExists = async (db: Cols, id: string) => !!(await db.batches.findOne({ id }));

async function assignmentSummary(db: Cols, a: Assignment) {
  const state = windowOf(a);
  const [students, subs, batch] = await Promise.all([
    studentsOf(db, a.batchId),
    db.submissions.find({ assignmentId: a.id }, { projection: { _id: 0, code: 0 } }).toArray(),
    db.batches.findOne({ id: a.batchId }),
  ]);
  const done = students.filter((st) => a.problemIds.every((p) => subs.some((s) => s.studentId === st.id && s.problemId === p))).length;
  return { ...a, startAt: a.startAt ?? null, state, batchName: batch?.name ?? "—", studentCount: students.length, submissionCount: subs.length, toReview: subs.filter((s) => s.reviewedAt === null).length, completed: done };
}

// ───────── auth
// Failed sign-ins are counted per email and per address. Too many in a row and that email / address is paused for a while.
const FAILS = new Map<string, { n: number; first: number }>();
const WINDOW_MS = 15 * 60_000, MAX_PER_EMAIL = 8, MAX_PER_ADDRESS = 40;
const tooMany = (key: string, max: number) => { const f = FAILS.get(key); return !!f && Date.now() - f.first < WINDOW_MS && f.n >= max; };
const noteFail = (key: string) => { const f = FAILS.get(key); if (!f || Date.now() - f.first >= WINDOW_MS) FAILS.set(key, { n: 1, first: Date.now() }); else f.n++; };
setInterval(() => { for (const [k, f] of FAILS) if (Date.now() - f.first >= WINDOW_MS) FAILS.delete(k); }, WINDOW_MS).unref();

route("POST", "/api/login", "any", async ({ db, body, ip }) => {
  const email = str(body.email).toLowerCase(), pw = typeof body.password === "string" ? body.password : "";
  const kEmail = "e:" + email, kIp = "i:" + ip;
  if (tooMany(kEmail, MAX_PER_EMAIL) || tooMany(kIp, MAX_PER_ADDRESS)) throw new HttpError(429, "Too many failed sign-in attempts. Please wait 15 minutes and try again.");
  const u = await db.users.findOne({ email }, HIDE);
  // also accept the password without stray leading/trailing spaces (a common copy-paste slip)
  if (!u || !(checkPw(pw, u) || (pw !== pw.trim() && checkPw(pw.trim(), u)))) { noteFail(kEmail); noteFail(kIp); throw new HttpError(401, "Wrong email or password"); }
  FAILS.delete(kEmail);
  const token = randomBytes(24).toString("hex");
  await db.sessions.insertOne({ _id: token, userId: u.id, at: Date.now() });
  return { token, user: pub(u) };
});
route("GET", "/api/me", "any", ({ user }) => ({ user: pub(user) }));
route("POST", "/api/logout", "any", async ({ db, token }) => { await db.sessions.deleteOne({ _id: token }); return { ok: true }; });

// ───────── forgot password (no email service: the admin hands out a short-lived one-time code)
const RESET_MINUTES = 30, MAX_CODE_TRIES = 5;
const newCode = () => { const a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; return Array.from(randomBytes(8), (b) => a[b % a.length]).join(""); };
const normCode = (v: unknown) => (typeof v === "string" ? v.toUpperCase().replace(/[^A-Z0-9]/g, "") : "");

// Always answers the same way, so it can't be used to find out which emails have an account.
route("POST", "/api/forgot", "any", async ({ db, body }) => {
  const email = str(body.email, 120).toLowerCase();
  const u = EMAIL.test(email) ? await db.users.findOne({ email, role: "student" }, HIDE) : null;
  if (u) {
    const cur = await db.resets.findOne({ _id: u.id });
    if (!cur || Date.now() - cur.requestedAt > 30_000) await db.resets.replaceOne({ _id: u.id }, { email: u.email, requestedAt: Date.now(), attempts: 0 }, { upsert: true });
  }
  return { ok: true };
});
route("POST", "/api/reset", "any", async ({ db, body }) => {
  const email = str(body.email, 120).toLowerCase(), code = normCode(body.code), pw = typeof body.password === "string" ? body.password.trim() : "";
  const fail = new HttpError(400, "That code is wrong or has expired. Ask your instructor for a new one.");
  const u = await db.users.findOne({ email, role: "student" }, HIDE);
  const r = u ? await db.resets.findOne({ _id: u.id }) : null;
  if (!u || !r || !r.hash || !r.salt || !r.expiresAt || Date.now() > r.expiresAt || r.attempts >= MAX_CODE_TRIES) throw fail;
  if (pw.length < 6) throw bad("Choose a password of at least 6 characters");
  const a = Buffer.from(scryptSync(code, r.salt, 32).toString("hex")), b = Buffer.from(r.hash);
  if (a.length !== b.length || !timingSafeEqual(a, b)) { await db.resets.updateOne({ _id: u.id }, { $inc: { attempts: 1 } }); throw fail; }
  await db.users.updateOne({ _id: u.id }, { $set: hashPw(pw) });
  await db.sessions.deleteMany({ userId: u.id });
  await db.resets.deleteOne({ _id: u.id });
  return { ok: true };
});
route("GET", "/api/admin/resets", "admin", async ({ db }) => {
  const now = Date.now(), rows = await db.resets.find({}).sort({ requestedAt: -1 }).toArray();
  const users = await db.users.find({ id: { $in: rows.map((r) => r._id) } }, HIDE).toArray();
  return { requests: rows.map((r) => { const u = users.find((x) => x.id === r._id); return { userId: r._id, name: u?.name ?? r.email, email: r.email, requestedAt: r.requestedAt, codeIssued: !!r.hash && !!r.expiresAt && r.expiresAt > now, expiresAt: r.expiresAt ?? null }; }) };
});
route("POST", "/api/admin/resets/:id/issue", "admin", async ({ db, params }) => {
  const u = await db.users.findOne({ id: params[0], role: "student" }, HIDE);
  if (!u) throw new HttpError(404, "Student not found");
  const code = newCode(), expiresAt = Date.now() + RESET_MINUTES * 60_000;
  const salt = randomBytes(16).toString("hex"), hash = scryptSync(code, salt, 32).toString("hex");
  await db.resets.updateOne({ _id: u.id }, { $set: { email: u.email, salt, hash, expiresAt, attempts: 0 }, $setOnInsert: { requestedAt: Date.now() } }, { upsert: true });
  return { code, expiresAt, minutes: RESET_MINUTES, name: u.name, email: u.email };
});
route("DELETE", "/api/admin/resets/:id", "admin", async ({ db, params }) => { await db.resets.deleteOne({ _id: params[0] }); return { ok: true }; });

// ───────── saved progress (code, notes, status…), one document per user
route("GET", "/api/progress", "any", async ({ db, user }) => ({ data: (await db.progress.findOne({ _id: user.id }))?.data ?? null }));
route("PUT", "/api/progress", "any", async ({ db, user, body }) => {
  const data = body.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) throw bad("Missing progress data");
  await db.progress.replaceOne({ _id: user.id }, { data: data as Record<string, unknown>, updatedAt: Date.now() }, { upsert: true });
  return { ok: true };
});

// ───────── admin: batches & students
route("GET", "/api/admin/overview", "admin", async ({ db }) => {
  const [batches, users, assignments, counts] = await Promise.all([
    db.batches.find({}, HIDE).sort({ createdAt: 1 }).toArray(),
    db.users.find({ role: "student" }, HIDE).sort({ createdAt: 1 }).toArray(),
    db.assignments.find({}, HIDE).sort({ createdAt: -1 }).toArray(),
    db.submissions.aggregate<{ _id: string; n: number }>([{ $group: { _id: "$studentId", n: { $sum: 1 } } }]).toArray(),
  ]);
  return {
    batches: batches.map((b) => ({ ...b, students: users.filter((u) => u.batchId === b.id).length, assignments: assignments.filter((a) => a.batchId === b.id).length })),
    students: users.map((u) => ({ ...pub(u), createdAt: u.createdAt, submissions: counts.find((c) => c._id === u.id)?.n ?? 0 })),
    assignments: await Promise.all(assignments.map((a) => assignmentSummary(db, a))),
  };
});
route("POST", "/api/admin/batches", "admin", async ({ db, body }) => {
  const name = str(body.name, 80);
  if (!name) throw bad("Give the batch a name");
  const all = await db.batches.find({}, HIDE).toArray();
  if (all.some((b) => b.name.toLowerCase() === name.toLowerCase())) throw bad("A batch with this name already exists");
  const b: Batch = { id: uid("b"), name, createdAt: Date.now() };
  await db.batches.insertOne({ _id: b.id, ...b });
  return b;
});
route("DELETE", "/api/admin/batches/:id", "admin", async ({ db, params }) => {
  const id = params[0];
  if ((await db.users.findOne({ batchId: id })) || (await db.assignments.findOne({ batchId: id }))) throw bad("Move or delete this batch's students and assignments first");
  await db.batches.deleteOne({ _id: id });
  return { ok: true };
});
route("POST", "/api/admin/students", "admin", async ({ db, body }) => {
  const batchId = str(body.batchId);
  if (!(await batchExists(db, batchId))) throw bad("Pick a batch");
  const rows = Array.isArray(body.students) ? body.students : [body];
  if (rows.length === 0 || rows.length > 300) throw bad("Add between 1 and 300 students at a time");
  const created: { name: string; email: string; password: string }[] = [], skipped: { email: string; reason: string }[] = [];
  for (const r of rows as Record<string, unknown>[]) {
    const name = str(r.name, 80), email = str(r.email, 120).toLowerCase();
    const password = typeof r.password === "string" && r.password.trim() ? r.password.trim() : randomPassword();
    if (!name || !EMAIL.test(email)) { skipped.push({ email: email || "(blank)", reason: "Needs a name and a valid email" }); continue; }
    if (password.length < 6) { skipped.push({ email, reason: "Password must be at least 6 characters" }); continue; }
    const id = uid("u");
    try { await db.users.insertOne({ _id: id, id, role: "student", name, email, ...hashPw(password), batchId, createdAt: Date.now() }); }
    catch (e) { if (e instanceof MongoServerError && e.code === 11000) { skipped.push({ email, reason: "Email already exists" }); continue; } throw e; }
    created.push({ name, email, password });
  }
  return { created, skipped };
});
route("PATCH", "/api/admin/students/:id", "admin", async ({ db, params, body }) => {
  const u = await db.users.findOne({ _id: params[0], role: "student" }, HIDE);
  if (!u) throw new HttpError(404, "Student not found");
  const set: Partial<User> = {};
  if (typeof body.batchId === "string") { if (!(await batchExists(db, body.batchId))) throw bad("Unknown batch"); set.batchId = body.batchId; }
  if (typeof body.name === "string" && str(body.name)) set.name = str(body.name, 80);
  let password: string | undefined;
  if (body.resetPassword) { password = typeof body.password === "string" && body.password.trim().length >= 6 ? body.password.trim() : randomPassword(); Object.assign(set, hashPw(password)); }
  if (Object.keys(set).length) await db.users.updateOne({ _id: u.id }, { $set: set });
  if (password) await db.sessions.deleteMany({ userId: u.id });
  return { user: pub({ ...u, ...set }), password };
});
route("DELETE", "/api/admin/students/:id", "admin", async ({ db, params }) => {
  const id = params[0];
  const r = await db.users.deleteOne({ _id: id, role: "student" });
  if (!r.deletedCount) throw new HttpError(404, "Student not found");
  await Promise.all([db.submissions.deleteMany({ studentId: id }), db.sessions.deleteMany({ userId: id }), db.progress.deleteOne({ _id: id })]);
  return { ok: true };
});

// ───────── admin: assignments
function parseAssignment(body: Record<string, unknown>) {
  const title = str(body.title, 120), instructions = str(body.instructions, 4000);
  const problemIds = Array.isArray(body.problemIds) ? [...new Set(body.problemIds.filter((x): x is string => typeof x === "string"))].slice(0, 60) : [];
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const dueAt = num(body.dueAt), startAt = num(body.startAt);
  if (startAt !== null && dueAt !== null && dueAt <= startAt) throw bad("The closing time must be after the opening time");
  if (!title) throw bad("Give the assignment a title");
  if (problemIds.length === 0) throw bad("Pick at least one problem");
  return { title, instructions, problemIds, startAt, dueAt };
}
route("POST", "/api/admin/assignments", "admin", async ({ db, body }) => {
  const batchId = str(body.batchId);
  if (!(await batchExists(db, batchId))) throw bad("Pick a batch");
  const a: Assignment = { id: uid("a"), batchId, ...parseAssignment(body), createdAt: Date.now() };
  await db.assignments.insertOne({ _id: a.id, ...a });
  return a;
});
route("PUT", "/api/admin/assignments/:id", "admin", async ({ db, params, body }) => {
  const a = await db.assignments.findOneAndUpdate({ _id: params[0] }, { $set: parseAssignment(body) }, { returnDocument: "after", ...HIDE });
  if (!a) throw new HttpError(404, "Assignment not found");
  return a;
});
route("DELETE", "/api/admin/assignments/:id", "admin", async ({ db, params }) => {
  await db.assignments.deleteOne({ _id: params[0] });
  await db.submissions.deleteMany({ assignmentId: params[0] });
  return { ok: true };
});
route("GET", "/api/admin/assignments/:id", "admin", async ({ db, params }) => {
  const a = await db.assignments.findOne({ _id: params[0] }, HIDE);
  if (!a) throw new HttpError(404, "Assignment not found");
  return {
    assignment: await assignmentSummary(db, a),
    students: (await studentsOf(db, a.batchId)).map(pub),
    submissions: await db.submissions.find({ assignmentId: a.id }, HIDE).toArray(), // includes code
  };
});
route("PATCH", "/api/admin/submissions/:id", "admin", async ({ db, params, body }) => {
  const set: Partial<Submission> = { reviewedAt: Date.now() };
  if (body.grade === null || body.grade === "") set.grade = null;
  else if (body.grade !== undefined) { const g = Number(body.grade); if (!Number.isFinite(g) || g < 0 || g > 100) throw bad("Grade must be between 0 and 100"); set.grade = Math.round(g); }
  if (typeof body.feedback === "string") set.feedback = body.feedback.slice(0, 4000);
  const s = await db.submissions.findOneAndUpdate({ _id: params[0] }, { $set: set }, { returnDocument: "after", ...HIDE });
  if (!s) throw new HttpError(404, "Submission not found");
  return s;
});

// ───────── student
route("GET", "/api/student/assignments", "student", async ({ db, user }) => {
  const batchId = user.batchId ?? "";
  const list = (await db.assignments.find({ batchId }, HIDE).toArray()).sort((a, b) => (a.startAt ?? a.createdAt) - (b.startAt ?? b.createdAt));
  const mine = await db.submissions.find({ studentId: user.id }, HIDE).toArray();
  return {
    batch: (await db.batches.findOne({ id: batchId }))?.name ?? null,
    assignments: list.map((a) => {
      const state = windowOf(a);
      // not open: only the title and schedule are revealed, never the problems or instructions
      if (state !== "open") return { id: a.id, title: a.title, startAt: a.startAt ?? null, dueAt: a.dueAt, state, problemCount: a.problemIds.length, problemIds: [] as string[], instructions: "", submissions: [] };
      return { ...a, startAt: a.startAt ?? null, state, problemCount: a.problemIds.length, submissions: mine.filter((s) => s.assignmentId === a.id).map((s) => subView(s, false)) };
    }),
  };
});
route("GET", "/api/student/assignments/:id", "student", async ({ db, user, params }) => {
  const a = await db.assignments.findOne({ _id: params[0], batchId: user.batchId ?? "" }, HIDE);
  if (!a) throw new HttpError(404, "Assignment not found");
  requireOpen(a);
  return { assignment: a, submissions: await db.submissions.find({ assignmentId: a.id, studentId: user.id }, HIDE).toArray() };
});
route("POST", "/api/student/submissions", "student", async ({ db, user, body }) => {
  const a = await db.assignments.findOne({ _id: str(body.assignmentId), batchId: user.batchId ?? "" }, HIDE);
  if (!a) throw new HttpError(404, "Assignment not found");
  requireOpen(a);
  const problemId = str(body.problemId);
  if (!a.problemIds.includes(problemId)) throw bad("This problem isn't part of the assignment");
  const code = typeof body.code === "string" ? body.code : "";
  if (!code.trim()) throw bad("Your code is empty");
  if (code.length > 100_000) throw bad("Code is too long");
  const lang = body.lang === "javascript" ? "javascript" : "python";
  const num = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 1000 ? v : null);
  let passed = num(body.passed), total = num(body.total);
  if (passed === null || total === null || passed > total) { passed = null; total = null; }
  const now = Date.now();
  const id = uid("s");
  const key = { assignmentId: a.id, problemId, studentId: user.id };
  return db.submissions.findOneAndUpdate(key, {
    $set: { lang, code, passed, total, error: str(body.error, 600) || null, submittedAt: now },
    $inc: { attempts: 1 },
    // submissions are rejected once the assignment closes, so none are late
    $setOnInsert: { _id: id, id, firstSubmittedAt: now, late: false, grade: null, feedback: "", reviewedAt: null },
  }, { upsert: true, returnDocument: "after", ...HIDE });
});

// ───────── dispatcher
// anything else under /api is a JSON 404, and every error becomes a JSON { error } the app can show
router.use("/api", (_req, _res, next) => next(new HttpError(404, "Not found")));
router.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const e = err as { status?: number; type?: string; message?: string };
  if (err instanceof HttpError) { res.status(err.status).json({ error: err.message }); return; }
  if (e.type === "entity.parse.failed") { res.status(400).json({ error: "Invalid JSON" }); return; }
  if (e.type === "entity.too.large") { res.status(413).json({ error: "Payload too large" }); return; }
  console.error("[api]", err);
  res.status(500).json({ error: "Server error" });
});

/** Connects to MongoDB right away (creating the first admin on an empty database) instead of waiting for the first request. */
export const warmUp = () => connect().then(() => undefined).catch((e) => {
  if (e instanceof ConfigError) { console.error("[api] Configuration error:", e.message); process.exit(1); }
  console.error("[api] MongoDB is not reachable yet (will retry on the next request):", e.message);
});

export const apiRouter = router;

// Recover an account straight from the database, e.g. the admin who can't sign in:
//   npm run reset-password -- admin@ladder.dev "NewPass123"
import "./env.js";
import { randomBytes, scryptSync } from "node:crypto";
import { MongoClient } from "mongodb";

const [email, password] = process.argv.slice(2);
if (!email || !password || password.trim().length < 6) { console.error('Usage: npm run reset-password -- <email> "<new password, at least 6 characters>"'); process.exit(1); }
const client = new MongoClient(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017", { serverSelectionTimeoutMS: 4000 });
try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "dsa_ladder");
  const salt = randomBytes(16).toString("hex");
  const u = await db.collection("users").findOneAndUpdate({ email: email.trim().toLowerCase() }, { $set: { salt, hash: scryptSync(password.trim(), salt, 32).toString("hex") } });
  if (!u) { console.error(`No account with the email ${email}`); process.exitCode = 1; }
  else { await db.collection("sessions").deleteMany({ userId: (u as unknown as { id: string }).id }); console.log(`Password changed for ${email}. They have been signed out everywhere.`); }
} finally { await client.close(); }

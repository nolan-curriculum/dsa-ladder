import { API_BASE } from "./api";
import { ALL_PROBLEMS } from "../data/curriculum";

const QUERY = `query sync($u: String!, $limit: Int) {
  matchedUser(username: $u) { username submitStatsGlobal { acSubmissionNum { difficulty count } } }
  recentAcSubmissionList(username: $u, limit: $limit) { titleSlug timestamp }
}`;

export interface SyncResult {
  username: string;
  profileSolved: number;          // total solved on LeetCode (all problems)
  fetched: number;                // distinct accepted problems the API returned
  matchedIds: string[];           // ladder problems found among them
  when: Record<string, number>;   // id -> solved timestamp (ms)
}

export async function fetchLeetCode(username: string): Promise<SyncResult> {
  const u = username.trim();
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(u)) throw new Error("That doesn't look like a valid LeetCode username.");
  let res: Response;
  try {
    res = await fetch(API_BASE + "/lc-api", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: QUERY, variables: { u, limit: 1000 } }) });
  } catch { throw new Error("Could not reach the sync proxy. Run the app with `npm run dev` (or `npm run preview`)."); }
  if (!res.ok) throw new Error(`LeetCode responded with ${res.status}. Try again in a minute.`);
  const json = await res.json();
  if (!json.data?.matchedUser) throw new Error(`No LeetCode user named “${u}”.`);

  const all = json.data.matchedUser.submitStatsGlobal.acSubmissionNum as { difficulty: string; count: number }[];
  const profileSolved = all.find((x) => x.difficulty === "All")?.count ?? 0;

  const firstSolved = new Map<string, number>(); // slug -> earliest ts (ms)
  for (const s of json.data.recentAcSubmissionList as { titleSlug: string; timestamp: string }[]) {
    const t = Number(s.timestamp) * 1000;
    const cur = firstSolved.get(s.titleSlug);
    if (cur === undefined || t < cur) firstSolved.set(s.titleSlug, t);
  }
  const matchedIds: string[] = [], when: Record<string, number> = {};
  for (const p of ALL_PROBLEMS) {
    if (!p.lc) continue; // platform-only and merely "related" problems are never auto-marked
    const t = firstSolved.get(p.lc);
    if (t !== undefined) { matchedIds.push(p.id); when[p.id] = t; }
  }
  return { username: json.data.matchedUser.username, profileSolved, fetched: firstSolved.size, matchedIds, when };
}

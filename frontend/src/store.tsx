import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { get, put } from "./lib/api";
import { ALL_PROBLEMS, TOPICS, type Problem, type Topic } from "./data/curriculum";
import type { StoredCase } from "./lib/spec";

export type Status = "todo" | "attempted" | "solved" | "revisit";
export const STATUS_LABEL: Record<Status, string> = {
  todo: "Not started", attempted: "Attempted", solved: "Solved", revisit: "Revisit",
};

interface Data {
  read: Record<string, boolean>;
  status: Record<string, Status>;
  solvedAt: Record<string, number>;
  notes: Record<string, string>;
  code: Record<string, string>;
  lang: "python" | "javascript";
  custom: Record<string, StoredCase[]>;
  hints: Record<string, number>;
  lc: { username: string; syncedAt: number | null; fetched: number };
}
const BASE_KEY = "ladder-v2";
const blank = (): Data => ({ read: {}, status: {}, solvedAt: {}, notes: {}, code: {}, lang: "python", custom: {}, hints: {}, lc: { username: "", syncedAt: null, fetched: 0 } });

function load(key: string): Data {
  try { return { ...blank(), ...JSON.parse(localStorage.getItem(key) || "{}") }; } catch { return blank(); }
}

interface Ctx {
  data: Data;
  statusOf: (id: string) => Status;
  setStatus: (id: string, s: Status) => void;
  toggleRead: (topicId: string) => void;
  setNote: (id: string, v: string) => void;
  setCode: (key: string, v: string) => void;
  setHints: (id: string, n: number) => void;
  addCustom: (id: string, c: StoredCase) => void;
  removeCustom: (id: string, i: number) => void;
  setLang: (l: "python" | "javascript") => void;
  markSolvedBulk: (ids: string[], when: Record<string, number>) => number;
  setLc: (p: Partial<Data["lc"]>) => void;
  reset: () => void;
  counts: Record<Status, number>;
  topicSolved: (t: Topic) => number;
  nextUp: { topic: Topic; problem?: Problem } | null;
}
const C = createContext<Ctx>(null as never);
export const useProgress = () => useContext(C);

/**
 * Progress is saved to MongoDB for a signed-in user (`userId`), with localStorage as an offline copy.
 * A "dirty" flag marks local changes the server hasn't confirmed, so they win on the next load.
 * `scope` keeps each signed-in student's local copy separate from other people on the same browser.
 */
export function ProgressProvider({ children, scope, userId }: { children: ReactNode; scope?: string; userId?: string }) {
  const KEY = scope ? `${BASE_KEY}:${scope}` : BASE_KEY;
  const [data, setData] = useState<Data>(() => load(KEY));
  const DIRTY = `${KEY}:dirty:${userId}`;
  const [ready, setReady] = useState(!userId);
  const synced = useRef<string | null>(null);   // what the server holds; null = not loaded, so never overwrite it
  const latest = useRef("");

  useEffect(() => {
    if (!userId) return;
    let live = true;
    get<{ data: Partial<Data> | null }>("/api/progress").then((r) => {
      if (!live) return;
      let dirty = false;
      try { dirty = localStorage.getItem(DIRTY) === "1"; } catch { /* storage unavailable */ }
      if (r.data && !dirty) { const next = { ...blank(), ...r.data }; synced.current = JSON.stringify(next); setData(next); }
      else synced.current = "";                 // nothing saved yet, or unsent local changes: upload the local copy
    }).catch(() => { /* offline: keep working from the local copy */ }).finally(() => { if (live) setReady(true); });
    return () => { live = false; };
  }, [userId, DIRTY]);

  useEffect(() => {
    if (!ready) return;
    const json = JSON.stringify(data);
    latest.current = json;
    try { localStorage.setItem(KEY, json); } catch { /* storage unavailable */ }
    if (!userId || json === synced.current) return;
    try { localStorage.setItem(DIRTY, "1"); } catch { /* storage unavailable */ }
    if (synced.current === null) return;
    const timer = setTimeout(() => {
      put("/api/progress", { data }).then(() => {
        synced.current = json;
        if (latest.current === json) try { localStorage.removeItem(DIRTY); } catch { /* storage unavailable */ }
      }).catch(() => { /* stays dirty; retried on the next change or reload */ });
    }, 800);
    return () => clearTimeout(timer);
  }, [data, ready, KEY, DIRTY, userId]);

  const value = useMemo<Ctx>(() => {
    const statusOf = (id: string): Status => data.status[id] ?? "todo";
    const counts: Record<Status, number> = { todo: 0, attempted: 0, solved: 0, revisit: 0 };
    ALL_PROBLEMS.forEach((p) => counts[statusOf(p.id)]++);
    const topicSolved = (t: Topic) => t.problems.filter((p) => statusOf(p.id) === "solved").length;

    let nextUp: Ctx["nextUp"] = null;
    for (const t of TOPICS) {
      if (!data.read[t.id]) { nextUp = { topic: t }; break; }
      const p = t.problems.find((q) => statusOf(q.id) !== "solved");
      if (p) { nextUp = { topic: t, problem: p }; break; }
    }
    return {
      data, statusOf, counts, topicSolved, nextUp,
      setStatus: (id, s) => setData((d) => {
        const solvedAt = { ...d.solvedAt };
        if (s === "solved") solvedAt[id] = d.solvedAt[id] ?? Date.now(); else delete solvedAt[id];
        return { ...d, status: { ...d.status, [id]: s }, solvedAt };
      }),
      toggleRead: (tid) => setData((d) => ({ ...d, read: { ...d.read, [tid]: !d.read[tid] } })),
      setNote: (id, v) => setData((d) => ({ ...d, notes: { ...d.notes, [id]: v } })),
      setCode: (k, v) => setData((d) => ({ ...d, code: { ...d.code, [k]: v } })),
      setHints: (id, n) => setData((d) => ({ ...d, hints: { ...d.hints, [id]: n } })),
      addCustom: (id, c) => setData((d) => ({ ...d, custom: { ...d.custom, [id]: [...(d.custom[id] ?? []), c] } })),
      removeCustom: (id, i) => setData((d) => ({ ...d, custom: { ...d.custom, [id]: (d.custom[id] ?? []).filter((_, n) => n !== i) } })),
      setLang: (l) => setData((d) => ({ ...d, lang: l })),
      setLc: (p) => setData((d) => ({ ...d, lc: { ...d.lc, ...p } })),
      markSolvedBulk: (ids, when) => {
        const added = ids.filter((id) => data.status[id] !== "solved").length;
        setData((d) => {
          const status = { ...d.status }, solvedAt = { ...d.solvedAt };
          for (const id of ids) { status[id] = "solved"; solvedAt[id] = d.solvedAt[id] ?? when[id] ?? Date.now(); }
          return { ...d, status, solvedAt };
        });
        return added;
      },
      reset: () => setData((d) => ({ ...blank(), lc: d.lc, lang: d.lang })),
    };
  }, [data]);
  if (!ready) return <div className="boot">Loading…</div>;
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useTheme() {
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    (document.documentElement.dataset.theme as "light" | "dark") ||
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("ladder-theme", theme); } catch { /* ignore */ }
  }, [theme]);
  return { theme, toggle: () => setTheme((t) => (t === "dark" ? "light" : "dark")) };
}

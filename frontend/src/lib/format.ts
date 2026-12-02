import type { Submission } from "./api";
import { getProblem, getTopic } from "../data/curriculum";

export const fmtDate = (t: number) => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
export const fmtDateTime = (t: number) => new Date(t).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** "in 3 days", "2 hours ago" */
export function relative(t: number, now = Date.now()) {
  const diff = t - now, abs = Math.abs(diff);
  const units: [number, string][] = [[86400000, "day"], [3600000, "hour"], [60000, "minute"]];
  for (const [ms, name] of units) if (abs >= ms) { const n = Math.round(abs / ms); const s = `${n} ${name}${n > 1 ? "s" : ""}`; return diff > 0 ? `in ${s}` : `${s} ago`; }
  return "just now";
}

export function dueInfo(dueAt: number | null, startAt?: number | null): { label: string; tone: "none" | "ok" | "soon" | "late" | "sched" } {
  const now = Date.now();
  if (startAt && now < startAt) return { label: `Opens ${fmtDateTime(startAt)}`, tone: "sched" };
  if (dueAt === null) return { label: "No closing time", tone: "none" };
  if (dueAt - now <= 0) return { label: `Closed ${relative(dueAt)}`, tone: "late" };
  return { label: `Closes ${relative(dueAt)}`, tone: dueAt - now < 2 * 86400000 ? "soon" : "ok" };
}

/** datetime-local value <-> epoch ms */
export const toLocalInput = (t: number | null) => {
  if (t === null) return "";
  const d = new Date(t), p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
export const fromLocalInput = (v: string) => { const t = v ? new Date(v).getTime() : NaN; return Number.isFinite(t) ? t : null; };

export type SubState = "none" | "passed" | "partial" | "manual";
export function subState(s?: Submission): SubState {
  if (!s) return "none";
  if (s.total === null || s.passed === null) return "manual";
  return s.passed === s.total ? "passed" : "partial";
}
export const SUB_LABEL: Record<SubState, string> = { none: "Not submitted", passed: "All tests passed", partial: "Some tests failing", manual: "Awaiting review" };

export function problemMeta(id: string) {
  const p = getProblem(id);
  return { id, title: p?.title ?? id, diff: p?.diff, topic: p ? getTopic(p.topic)?.title ?? "" : "", graded: !!p?.spec, exists: !!p };
}

export const downloadCsv = (name: string, rows: (string | number)[][]) => {
  const esc = (v: string | number) => { const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const url = URL.createObjectURL(new Blob([rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv" }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
};

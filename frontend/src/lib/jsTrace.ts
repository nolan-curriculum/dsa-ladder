import { instrument } from "./jsInstrument";
import PRELUDE from "./prelude.js?raw";
import type { TraceResult, TraceStep } from "./runner";

const MAX_STEPS = 3000;

function fmt(v: unknown, depth = 0, seen: unknown[] = []): string {
  if (v === undefined) return "undefined";
  if (v === null) return "null";
  switch (typeof v) {
    case "string": return JSON.stringify(v);
    case "number": case "boolean": case "bigint": return String(v);
    case "symbol": return v.toString();
    case "function": return "ƒ " + (v.name || "anonymous");
  }
  const o = v as object;
  const show = (o as Record<symbol, unknown>)[Symbol.for("ladder.show")];
  if (typeof show === "function") return String(show.call(o));
  if (seen.includes(o)) return "[Circular]";
  if (depth > 3) return Array.isArray(o) ? "[…]" : "{…}";
  const next = [...seen, o];
  const cap = (items: string[], total: number) => items.slice(0, 30).join(", ") + (total > 30 ? `, … +${total - 30}` : "");
  let s: string;
  if (Array.isArray(o)) s = "[" + cap(o.slice(0, 31).map((x) => fmt(x, depth + 1, next)), o.length) + "]";
  else if (o instanceof Map) s = `Map(${o.size}) {` + cap([...o].slice(0, 31).map(([k, x]) => `${fmt(k, depth + 1, next)} => ${fmt(x, depth + 1, next)}`), o.size) + "}";
  else if (o instanceof Set) s = `Set(${o.size}) {` + cap([...o].slice(0, 31).map((x) => fmt(x, depth + 1, next)), o.size) + "}";
  else {
    const name = (o as { constructor?: { name?: string } }).constructor?.name;
    const keys = Object.keys(o);
    s = (name && name !== "Object" ? name + " " : "") + "{" + cap(keys.slice(0, 31).map((k) => `${k}: ${fmt((o as Record<string, unknown>)[k], depth + 1, next)}`), keys.length) + "}";
  }
  return s.length > 200 ? s.slice(0, 197) + "…" : s;
}

export function runJsTrace(src: string, caseSpec?: { fn: string }): TraceResult {
  const steps: TraceStep[] = [];
  const stack: string[] = ["main"];
  let out = "";
  let lastLine = 0;

  const vars = (snap: () => Record<string, unknown>) => {
    const res: Record<string, string> = {};
    let o: Record<string, unknown> = {};
    try { o = snap(); } catch { /* ignore */ }
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === "function") continue; // hide functions/classes, like the Python tracer
      res[k] = fmt(v);
    }
    return res;
  };
  const push = (line: number, event: "line" | "return", snap: () => Record<string, unknown>, ret: string | null) => {
    if (steps.length >= MAX_STEPS) throw new Error(`Trace limit reached (${MAX_STEPS} steps). Possible infinite loop.`);
    lastLine = line;
    steps.push({ line, event, stack: [...stack], vars: vars(snap), ret, out: out.length });
  };

  const hooks = {
    __t: (line: number, snap: () => Record<string, unknown>) => push(line, "line", snap, null),
    __enter: (name: string) => { stack.push(name); },
    __exit: () => { stack.pop(); },
    __ret: (line: number, snap: () => Record<string, unknown>, value?: unknown) => { push(line, "return", snap, fmt(value)); return value; },
  };
  const log = (...args: unknown[]) => { out += args.map((a) => (typeof a === "string" ? a : fmt(a))).join(" ") + "\n"; };
  const cons = { log, info: log, warn: log, error: log, debug: log };

  let error: TraceResult["error"] = null;
  let caseResult: TraceResult["caseResult"];
  try {
    const code = instrument(src);
    const driver = caseSpec && /^[A-Za-z_$][\w$]*$/.test(caseSpec.fn) ? `\n;__ladder.traceCase(() => ${caseSpec.fn}, ${JSON.stringify(caseSpec)});` : "";
    // user code runs in an inner function so it may redeclare helper names (e.g. its own ListNode)
    const body = `${PRELUDE}\n;(function(){\n${code}${driver}\n})();\nreturn __ladder.last;`;
    caseResult = new Function("__t", "__enter", "__exit", "__ret", "console", body)(hooks.__t, hooks.__enter, hooks.__exit, hooks.__ret, cons);
  } catch (e) {
    const err = e as Error & { loc?: { line: number } };
    const isSyntax = err instanceof SyntaxError || err.loc !== undefined;
    error = { msg: (isSyntax ? "SyntaxError: " : err.name + ": ") + err.message.replace(/ \(\d+:\d+\)$/, ""), line: isSyntax ? err.loc?.line ?? null : lastLine || null };
  }
  return { steps, out, error, caseResult: caseResult ?? undefined };
}

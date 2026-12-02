export interface Case { args: unknown[]; expected: unknown; /** a large generated test, run to catch slow solutions */ perf?: boolean }
export type Check = "head" | "unordered" | "unordered2" | "inner" | "design" | "inplace" | "bst";
/** Time allowed for one test (milliseconds). A test that takes longer is a Time Limit Exceeded. Python in the browser is slower than JavaScript, so it gets more. */
export const LIMIT_MS = { python: 4000, javascript: 1500 } as const;
export interface SpecJson { fn: string; check?: Check; tests: Case[]; limitMs?: number }
export interface CaseResult { ok: boolean; actual: unknown; note: string | null; error: string | null; /** running time of this test */ ms?: number; /** the test ran past the time limit */ tle?: boolean; /** not run, because an earlier test timed out */ skipped?: boolean }
export interface TestReport { error: { msg: string; line: number | null } | null; out: string; results: CaseResult[]; limitMs?: number }

/** What a test run looks like when test number `at` never finished (the page had to stop it): that test is a Time Limit Exceeded and the rest are not run. */
export function timedOutReport(finished: CaseResult[], total: number, limitMs: number): TestReport {
  const results: CaseResult[] = finished.filter(Boolean).slice(0, total);
  results.push({ ok: false, actual: null, note: null, error: null, tle: true, ms: limitMs });
  while (results.length < total) results.push({ ok: false, actual: null, note: null, error: null, skipped: true, ms: 0 });
  return { error: null, out: "", results, limitMs };
}

const chain = (a: unknown[], sep = " → ") => (a.length ? a.join(sep) : "empty list");

/** Human-readable form of a test value (tagged list structures or plain JSON). */
/** Writes whole numbers as 2.0 instead of 2, for parameters and results that are floating point. */
const floatJson = (v: unknown) => JSON.stringify(v, (_k, x) => (typeof x === "number" && Number.isInteger(x) ? `__F${x}__` : x)).replace(/"__F(-?\d+)__"/g, "$1.0");

export function describe(v: unknown, float = false): string {
  if (v === null || v === undefined) return "null";
  if (typeof v === "object" && !Array.isArray(v)) {
    const o = v as Record<string, any>;
    if ("ll" in o) return chain(o.ll);
    if ("dl" in o) return chain(o.dl, " ⇄ ");
    if ("node" in o) {
      const { vals, idx } = o.node as { vals: number[]; idx: number };
      const seen = chain(vals.slice(idx));
      const hidden = idx > 0 ? ` (the earlier nodes ${vals.slice(0, idx).join(" → ")} are not reachable)` : "";
      return `${seen}${hidden} · this first node is the one you receive. Full list: ${chain(vals)}`;
    }
    if ("dlnode" in o) return `the node holding ${o.dlnode.vals[o.dlnode.idx]} (position ${o.dlnode.idx + 1}) in the list ${chain(o.dlnode.vals, " ⇄ ")}`;
    if ("y" in o) {
      const side = (a: number[]) => [...a, ...(o.y.c.length ? [`[${o.y.c.join(" → ")}]`] : [])].join(" → ") || "empty list";
      return `A: ${side(o.y.a)} · B: ${side(o.y.b)}${o.y.c.length ? " (shared part in brackets)" : " (no shared part)"}`;
    }
    if ("cyc" in o) return o.cyc.pos < 0 ? `${chain(o.cyc.vals)} · pos = -1 (no cycle)` : `${o.cyc.vals.join(" → ")} · pos = ${o.cyc.pos} (last node links back to the node with value ${o.cyc.vals[o.cyc.pos]})`;
    if ("rl" in o) return "[" + o.rl.map((r: [number, number | null]) => `(${r[0]}, ${r[1] === null ? "null" : "#" + r[1]})`).join(", ") + "] as (value, random index)";
    if ("fl" in o) return "columns " + o.fl.map((c: number[]) => c.join("↓")).join("  →  ");
    if ("nodeval" in o) return o.nodeval === null ? "null (no such node)" : `the node with value ${o.nodeval}`;
    if ("bottomlist" in o) return o.bottomlist.join(" ↓ ");
    if ("tree" in o) return o.tree.length ? `[${o.tree.map((x: unknown) => (x === null ? "null" : x)).join(", ")}] (level order, null = no child)` : "empty tree (null)";
    if ("tn" in o) return o.tn === null ? "null (no such node)" : `the node with value ${o.tn} in the tree`;
    if ("ints" in o) return `${o.ints.n.toLocaleString()} ${o.ints.sorted ? "sorted " : ""}${o.ints.distinct ? "distinct " : ""}numbers (generated)`;
    if ("str" in o) return `a string of ${o.str.n.toLocaleString()} characters (generated)`;
    if ("seq" in o) return `${o.seq.n.toLocaleString()} numbers: ${o.seq.start}, ${o.seq.start + o.seq.step}, ${o.seq.start + 2 * o.seq.step}, … (generated)`;
    if ("rep" in o) return `${typeof o.rep.v === "string" ? "a string" : "an array"} of ${o.rep.n.toLocaleString()} × ${JSON.stringify(o.rep.v)} (generated)`;
    if ("cat" in o) return "a long input built from repeated parts (generated)";
    if ("grid" in o) return `a ${o.grid.r} × ${o.grid.c} grid (generated)`;
    if ("intervals" in o) return `${o.intervals.n.toLocaleString()} intervals (generated)`;
    if ("hash" in o) return "a large answer (checked by checksum)";
    if ("anyof" in o) return `any of ${o.anyof.map((x: unknown) => JSON.stringify(x)).join(", ")}`;
    if ("guess" in o) return `${o.guess.n} (the number picked is ${o.guess.pick})`;
    if ("inplace" in o) {
      const e = o.inplace, parts: string[] = [];
      if ("ret" in e) parts.push(`returns ${JSON.stringify(e.ret)}`);
      if ("args0" in e) parts.push(`the first ${e.args0.length} item${e.args0.length === 1 ? "" : "s"} of the array become ${JSON.stringify(e.args0)}`);
      return parts.join(", and ");
    }
    if ("graph" in o) return o.graph.length ? `adjacency list ${JSON.stringify(o.graph)} (node i+1 is connected to the nodes listed at index i)` : "empty graph (null)";
  }
  return float ? floatJson(v) : JSON.stringify(v);
}

export const describeArgs = (args: unknown[]) => args.map((a) => describe(a)).join("  ·  ");

export const camel = (s: string) => s.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());

// ───────────── parameter / return metadata (inferred from the first test case) ─────────────
export type Kind = "ll" | "dl" | "node" | "dlnode" | "y" | "cyc" | "rl" | "fl" | "num" | "str" | "arr" | "bool" | "nodeval" | "bottomlist" | "tree" | "tn" | "graph" | "json" | "guess" | "inplace" | "anyof";
const TAGS: Kind[] = ["ll", "dl", "node", "dlnode", "y", "cyc", "rl", "fl", "nodeval", "bottomlist", "tree", "tn", "graph", "guess", "inplace", "anyof"];

export function kindOf(v: unknown): Kind {
  if (v !== null && typeof v === "object" && !Array.isArray(v)) {
    const k = TAGS.find((t) => t in (v as object));
    if (k) return k;
  }
  if (typeof v === "boolean") return "bool";
  if (typeof v === "number") return "num";
  if (typeof v === "string") return "str";
  if (Array.isArray(v)) return v.every((x) => Number.isInteger(x)) ? "arr" : "json";
  return "nodeval";
}

export interface Slot { kind: Kind; names: string[] }
const takes = (k: Kind) => (k === "dlnode" || k === "y" ? 2 : 1);

/** Which parameter name(s) each test argument fills (a doubly-linked node arg fills "head, node"). */
export function argSlots(spec: { params: string; tests: Case[] }, js = false): Slot[] {
  const names = spec.params.split(",").map((s) => s.trim()).map((s) => (js ? camel(s) : s));
  let n = 0;
  return spec.tests[0].args.map((a) => {
    const kind = kindOf(a), c = takes(kind);
    const slot = { kind, names: names.slice(n, n + c) };
    n += c;
    return slot;
  });
}

const PY_TYPE: Record<Kind, string> = { ll: "Optional[ListNode]", dl: "Optional[DListNode]", node: "ListNode", dlnode: "DListNode", y: "Optional[ListNode]", cyc: "Optional[ListNode]", rl: "Optional[RandomNode]", fl: "Optional[FlatNode]", num: "int", str: "str", arr: "List[int]", bool: "bool", nodeval: "Optional[ListNode]", bottomlist: "Optional[FlatNode]", tree: "Optional[TreeNode]", tn: "TreeNode", graph: "Optional[Node]", json: "list", guess: "int", inplace: "None", anyof: "int" };
const JS_TYPE: Record<Kind, string> = { ll: "ListNode|null", dl: "DListNode|null", node: "ListNode", dlnode: "DListNode", y: "ListNode|null", cyc: "ListNode|null", rl: "RandomNode|null", fl: "FlatNode|null", num: "number", str: "string", arr: "number[]", bool: "boolean", nodeval: "ListNode|null", bottomlist: "FlatNode|null", tree: "TreeNode|null", tn: "TreeNode", graph: "Node|null", json: "any[]", guess: "number", inplace: "void", anyof: "number" };
const NAME_DESC: Record<string, string> = { val: "the value to insert", x: "the target value", k: "the position / count k", n: "the integer n", arr: "the input array", l1: "head of the first list", l2: "head of the second list", list1: "head of the first sorted list", list2: "head of the second sorted list", head_a: "head of list A", head_b: "head of list B" };
const KIND_DESC: Record<Kind, string> = { ll: "head of the singly linked list (None / null when empty)", dl: "head of the doubly linked list (None / null when empty)", node: "a node of the list", dlnode: "a node that belongs to the list", y: "list head", cyc: "head of a list that may contain a cycle", rl: "head of a list whose nodes also have a random pointer", fl: "head of a multi-level list: next goes across, bottom goes down", num: "an integer", str: "a string", arr: "an array of integers", bool: "a boolean", nodeval: "a node", bottomlist: "a node", tree: "root of the binary tree (None / null when empty)", tn: "a node of the tree", graph: "a node of the graph (None / null when empty)", json: "the input", guess: "the upper limit n of the range 1..n", inplace: "nothing", anyof: "the result" };

/** Neutral type of a set of sample values: int, float, str, bool, or [T] for arrays. */
function inferType(samples: unknown[]): string {
  const vals = samples.filter((x) => x !== null && x !== undefined);
  if (vals.length && vals.every(Array.isArray)) {
    const inner = (vals as unknown[][]).flat();
    return "[" + (inner.length ? inferType(inner) : "int") + "]";
  }
  const v = vals[0];
  if (typeof v === "boolean") return "bool";
  if (typeof v === "number") return vals.every((x) => Number.isInteger(x)) ? "int" : "float";
  if (typeof v === "string") return "str";
  return "any";
}
const toPy = (t: string): string => t.startsWith("[") ? `List[${toPy(t.slice(1, -1))}]` : ({ int: "int", float: "float", str: "str", bool: "bool", any: "object" } as Record<string, string>)[t] ?? t;
const toJs = (t: string): string => t.startsWith("[") ? `${toJs(t.slice(1, -1))}[]` : ({ int: "number", float: "number", str: "string", bool: "boolean", any: "any" } as Record<string, string>)[t] ?? t;
const PLAIN: Kind[] = ["num", "str", "arr", "bool", "json"];
const plainType = (samples: unknown[], js: boolean) => (js ? toJs : toPy)(inferType(samples));

export interface ParamDoc { name: string; type: string; desc: string }
export function paramDocs(spec: { params: string; tests: Case[]; pdesc?: Record<string, string>; ptypes?: Record<string, string> }, js: boolean): ParamDoc[] {
  const T = js ? JS_TYPE : PY_TYPE;
  const out: ParamDoc[] = [];
  argSlots(spec, js).forEach((s, ai) => {
    s.names.forEach((name, i) => {
      const base = name.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());
      const isNodeSecond = s.kind === "dlnode" && i === 1;
      const kind: Kind = s.kind === "dlnode" ? (i === 0 ? "dl" : "dlnode") : s.kind === "y" ? "ll" : s.kind;
      const plain = PLAIN.includes(kind) ? plainType(spec.tests.map((t) => t.args[ai]), js) : null;
      const forced = spec.ptypes?.[base];
      out.push({ name, type: forced ? (js ? toJs : toPy)(forced) : plain ?? (kind === "node" || isNodeSecond ? T[s.kind === "dlnode" ? "dlnode" : "node"] : T[kind]),
        desc: spec.pdesc?.[base] ?? NAME_DESC[base] ?? (isNodeSecond ? "a node that belongs to the list" : KIND_DESC[kind]) });
    });
  });
  return out;
}

export function returnDoc(spec: { check?: Check; tests: Case[]; rdesc?: string; rtype?: string }, js: boolean): { type: string; desc: string } {
  const own = spec.rdesc;
  if (spec.rtype) return { type: (js ? toJs : toPy)(spec.rtype), desc: own ?? "the result" };
  if (spec.check === "head") return { type: js ? "void" : "None", desc: "nothing: the list is modified in place" };
  const k = kindOf(spec.tests[0].expected);
  const ty = PLAIN.includes(k) ? plainType(spec.tests.map((t) => t.expected), js) : (js ? JS_TYPE : PY_TYPE)[k];
  if (own) return { type: ty, desc: own };
  const bottom = k === "bottomlist";
  const desc: Partial<Record<Kind, string>> = { ll: "head of the resulting list", dl: "head of the resulting list", nodeval: "the requested node itself (None / null if there is none)", bottomlist: "head of the flattened list (linked through bottom)", rl: "head of the copied list", bool: "true or false", num: "an integer", arr: "an array of integers", tree: "the root of the resulting tree" };
  return { type: ty, desc: desc[k] ?? (bottom ? "" : "the result") };
}

export const pySignature = (fn: string, spec: { params: string; tests: Case[]; check?: Check }) =>
  `def ${fn}(${paramDocs(spec, false).map((p) => `${p.name}: ${p.type}`).join(", ")}) -> ${returnDoc(spec, false).type}:`;
export const jsSignature = (fn: string, spec: { params: string; tests: Case[]; check?: Check }) =>
  `function ${camel(fn)}(${paramDocs(spec, true).map((p) => p.name).join(", ")})`;

// ───────────── custom test-case input ─────────────
export interface Field { label: string; hint: string }
export const FIELDS: Record<Kind, Field[]> = {
  ll: [{ label: "values", hint: "1, 2, 3  (leave empty for an empty list)" }],
  dl: [{ label: "values", hint: "1, 2, 3  (leave empty for an empty list)" }],
  node: [{ label: "list values", hint: "4, 5, 1, 9" }, { label: "position of the given node", hint: "1 = first node, 2 = second ..." }],
  dlnode: [{ label: "list values", hint: "1, 2, 3, 4" }, { label: "position of the given node", hint: "1 = first node, 2 = second ..." }],
  y: [{ label: "A only", hint: "4, 1" }, { label: "B only", hint: "5, 6, 1" }, { label: "shared tail", hint: "8, 4, 5  (empty = no intersection)" }],
  cyc: [{ label: "list values", hint: "3, 2, 0, -4" }, { label: "pos (0-based index the tail links back to)", hint: "-1 means no cycle" }],
  rl: [{ label: "nodes as value:randomIndex", hint: "7:null, 13:0, 11:4  (random index 0-based, or null)" }],
  fl: [{ label: "columns, each sorted, separated by |", hint: "5, 7, 8 | 10, 20 | 19, 22" }],
  num: [{ label: "integer", hint: "e.g. 3" }],
  str: [{ label: "text", hint: "" }],
  arr: [{ label: "values", hint: "1, 2, 3" }],
  bool: [{ label: "true or false", hint: "true" }],
  nodeval: [{ label: "value of that node, or null", hint: "8  or  null" }],
  bottomlist: [{ label: "values in order", hint: "1, 2, 3" }],
  tree: [{ label: "level-order values, null for a missing child", hint: "3, 9, 20, null, null, 15, 7" }],
  tn: [{ label: "value of that node (it must exist in the tree)", hint: "5" }],
  graph: [{ label: "adjacency list as JSON (node i+1 lists its neighbours)", hint: "[[2,4],[1,3],[2,4],[1,3]]" }],
  json: [{ label: "value as JSON", hint: '[["a","b"],["c"]]' }],
  guess: [{ label: "n (numbers go from 1 to n)", hint: "10" }, { label: "the number that was picked", hint: "6" }],
  inplace: [{ label: "expected result as JSON", hint: '{"ret": 4, "args0": ["a","2","b","2"]}' }],
  anyof: [{ label: "accepted answers, separated by commas", hint: "1, 5" }],
};

const ints = (s: string, what: string): number[] => {
  const parts = s.split(",").map((x) => x.trim()).filter((x) => x !== "");
  return parts.map((x) => { const n = Number(x); if (!Number.isFinite(n) || !Number.isInteger(n)) throw new Error(`"${x}" in ${what} is not an integer.`); return n; });
};
const idx = (s: string, len: number, what: string, min = 0) => {
  const [n] = ints(s, what);
  if (n === undefined) throw new Error(`Enter ${what}.`);
  if (n < min || n >= len) throw new Error(`${what} must be between ${min} and ${len - 1}.`);
  return n;
};

export function parseKind(kind: Kind, f: string[]): unknown {
  switch (kind) {
    case "ll": return { ll: ints(f[0], "values") };
    case "dl": return { dl: ints(f[0], "values") };
    case "node": case "dlnode": {
      const vals = ints(f[0], "values"); if (!vals.length) throw new Error("The list needs at least one value.");
      const pos = idx(f[1], vals.length + 1, "node position", 1);
      return { [kind]: { vals, idx: pos - 1 } };
    }
    case "y": return { y: { a: ints(f[0], "A only"), b: ints(f[1], "B only"), c: ints(f[2], "shared tail") } };
    case "cyc": {
      const vals = ints(f[0], "values"); const [pos] = ints(f[1] || "-1", "tail index");
      if (vals.length === 0 && pos !== -1) throw new Error("An empty list can't have a cycle.");
      if (pos < -1 || pos >= vals.length) throw new Error(`Tail index must be -1 or between 0 and ${vals.length - 1}.`);
      return { cyc: { vals, pos } };
    }
    case "rl": {
      const toks = f[0].split(",").map((x) => x.trim()).filter(Boolean);
      const rows = toks.map((t) => {
        const [v, r = "null"] = t.split(":").map((x) => x.trim());
        const val = Number(v); if (!Number.isInteger(val)) throw new Error(`"${t}" should look like 7:null or 13:0.`);
        const rand = r === "null" || r === "" ? null : Number(r);
        if (rand !== null && (!Number.isInteger(rand) || rand < 0 || rand >= toks.length)) throw new Error(`Random index in "${t}" must be null or 0..${toks.length - 1}.`);
        return [val, rand];
      });
      return { rl: rows };
    }
    case "fl": {
      const cols = f[0].split("|").map((c) => ints(c, "a column")).filter((c) => c.length);
      for (const c of cols) if (c.some((x, i) => i > 0 && x < c[i - 1])) throw new Error("Each column must be sorted ascending.");
      return { fl: cols };
    }
    case "num": { const [n] = ints(f[0], "the value"); if (n === undefined) throw new Error("Enter an integer."); return n; }
    case "arr": return ints(f[0], "values");
    case "str": return f[0];
    case "bool": { const t = f[0].trim().toLowerCase(); if (t !== "true" && t !== "false") throw new Error("Type true or false."); return t === "true"; }
    case "nodeval": { const t = f[0].trim().toLowerCase(); if (t === "null" || t === "none" || t === "") return { nodeval: null }; const [n] = ints(t, "the value"); return { nodeval: n }; }
    case "bottomlist": return { bottomlist: ints(f[0], "values") };
    case "tree": {
      const toks = f[0].split(",").map((x) => x.trim()).filter((x) => x !== "");
      return { tree: toks.map((t) => { if (t.toLowerCase() === "null") return null; const n = Number(t); if (!Number.isInteger(n)) throw new Error(`"${t}" is not an integer or null.`); return n; }) };
    }
    case "tn": { const [n] = ints(f[0], "the node value"); if (n === undefined) throw new Error("Enter the value of a node."); return { tn: n }; }
    case "graph": { try { const v = JSON.parse(f[0] || "[]"); if (!Array.isArray(v) || !v.every((r) => Array.isArray(r))) throw 0; return { graph: v }; } catch { throw new Error("Enter an adjacency list like [[2,4],[1,3],[2,4],[1,3]]."); } }
    case "guess": { const [n, pick] = [...ints(f[0], "n"), ...ints(f[1] || "", "the picked number")]; if (!(n >= 1) || !(pick >= 1 && pick <= n)) throw new Error("n must be at least 1, and the picked number must be between 1 and n."); return { guess: { n, pick } }; }
    case "anyof": return { anyof: ints(f[0], "the accepted answers") };
    case "inplace": { try { const v = JSON.parse(f[0]); return { inplace: v }; } catch { throw new Error("That isn't valid JSON."); } }
    case "json": { try { return JSON.parse(f[0]); } catch { throw new Error("That isn't valid JSON."); } }
  }
}

/** Placeholder expected value when the learner only wants to see their output. */
export const dummyExpected = (kind: Kind): unknown => ({ ll: { ll: [] }, dl: { dl: [] }, nodeval: { nodeval: null }, bottomlist: { bottomlist: [] }, rl: { rl: [] }, tree: { tree: [] }, tn: { tn: null }, graph: { graph: [] }, json: [], guess: { guess: { n: 1, pick: 1 } }, inplace: { inplace: {} }, anyof: { anyof: [0] }, bool: true, num: 0, arr: [], str: "" } as Partial<Record<Kind, unknown>>)[kind] ?? { ll: [] };

export interface StoredCase { args: unknown[]; expected: unknown; noExpected?: boolean }

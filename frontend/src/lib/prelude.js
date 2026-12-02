// Inbuilt helpers for linked-list practice (JavaScript). Runs before your code and is never traced.
const __SHOW = Symbol.for("ladder.show");
function __chain(node, attr, sep, limit = 14) {
  const parts = [], seen = new Set();
  let cur = node;
  while (cur !== null && cur !== undefined) {
    if (seen.has(cur)) { parts.push("loop to " + cur.val); return parts.join(sep); }
    if (parts.length >= limit) { parts.push("..."); return parts.join(sep); }
    seen.add(cur); parts.push(String(cur.val)); cur = cur[attr];
  }
  parts.push("null");
  return parts.join(sep);
}
class ListNode {
  constructor(val = 0, next = null) { this.val = val; this.next = next; }
  [__SHOW]() { return __chain(this, "next", " -> "); }
}
class DListNode {
  constructor(val = 0, prev = null, next = null) { this.val = val; this.prev = prev; this.next = next; }
  [__SHOW]() { return __chain(this, "next", " <-> "); }
}
class RandomNode {
  constructor(val = 0, next = null, random = null) { this.val = val; this.next = next; this.random = random; }
  [__SHOW]() { return __chain(this, "next", " -> "); }
}
class FlatNode {
  constructor(val = 0, next = null, bottom = null) { this.val = val; this.next = next; this.bottom = bottom; }
  [__SHOW]() { return __chain(this, "next", " -> "); }
}
function buildList(arr) { let head = null; for (let i = arr.length - 1; i >= 0; i--) head = new ListNode(arr[i], head); return head; }
function toList(head, limit = 100000) {
  const out = [];
  while (head !== null && head !== undefined) { out.push(head.val); head = head.next; if (out.length > limit) throw new Error("list is too long or has a cycle"); }
  return out;
}
function printList(head) { console.log([...toList(head).map(String), "null"].join(" -> ")); }
function buildDList(arr) {
  let head = null, tail = null;
  for (const v of arr) { const n = new DListNode(v, tail); if (tail === null) head = n; else tail.next = n; tail = n; }
  return head;
}
function toDList(head, limit) { return toList(head, limit); }
function printDList(head) { console.log(["null", ...toList(head).map(String), "null"].join(" <-> ")); }
function nodeAt(head, i) { for (let k = 0; k < i; k++) head = head.next; return head; }

class TreeNode {
  constructor(val = 0, left = null, right = null) { this.val = val; this.left = left; this.right = right; }
  [__SHOW]() { return "Tree" + JSON.stringify(treeToList(this)); }
}
class Node {
  constructor(val = 0, neighbors = []) { this.val = val; this.neighbors = neighbors; }
  [__SHOW]() { return "Node(" + this.val + ", neighbors=[" + this.neighbors.map((n) => n.val).join(", ") + "])"; }
}
function buildTree(arr) {
  if (!arr || arr.length === 0 || arr[0] === null) return null;
  const root = new TreeNode(arr[0]), queue = [root];
  let i = 1, qi = 0;
  while (qi < queue.length && i < arr.length) {
    const cur = queue[qi++];
    if (i < arr.length && arr[i] !== null) { cur.left = new TreeNode(arr[i]); queue.push(cur.left); }
    i++;
    if (i < arr.length && arr[i] !== null) { cur.right = new TreeNode(arr[i]); queue.push(cur.right); }
    i++;
  }
  return root;
}
function treeToList(root, limit = 10000) {
  if (root === null || root === undefined) return [];
  const out = [], queue = [root];
  for (let qi = 0; qi < queue.length; qi++) {
    const n = queue[qi];
    if (n === null || n === undefined) { out.push(null); continue; }
    out.push(n.val); queue.push(n.left ?? null, n.right ?? null);
    if (out.length > limit) throw new Error("tree is too large or has a cycle");
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}
function printTree(root) { console.log(JSON.stringify(treeToList(root))); }
function buildGraph(adj) {
  if (!adj || adj.length === 0) return null;
  const nodes = adj.map((_, i) => new Node(i + 1));
  adj.forEach((ns, i) => { nodes[i].neighbors = ns.map((j) => nodes[j - 1]); });
  return nodes[0];
}
function graphNodes(start) {
  const seen = new Set(), order = [], stack = start ? [start] : [];
  while (stack.length) { const n = stack.pop(); if (seen.has(n)) continue; seen.add(n); order.push(n); for (const m of n.neighbors) stack.push(m); }
  return order;
}
function graphToAdj(start) {
  if (!start) return [];
  const seen = new Set([start]), order = [start], q = [start];
  while (q.length) { const cur = q.shift(); for (const nb of cur.neighbors) if (!seen.has(nb)) { seen.add(nb); order.push(nb); q.push(nb); } }
  const byVal = new Map(); for (const n of order) if (!byVal.has(n.val)) byVal.set(n.val, n);
  return [...byVal.keys()].sort((a, b) => a - b).map((v) => byVal.get(v).neighbors.map((nb) => nb.val));
}

// ---- large generated inputs (the same generator exists in prelude.py, so both languages build identical data)
const GEN_KEYS = ["ints", "str", "seq", "rep", "cat", "grid", "intervals"];
class Rng {
  constructor(seed) { this.s = (Math.imul(seed, 2654435761 | 0) + 12345) >>> 0; }
  next() { this.s = (Math.imul(this.s, 1664525) + 1013904223) >>> 0; return this.s >>> 8; }
  below(k) { const a = this.next(), b = this.next(); return (a * 16777216 + b) % k; }
}
const isGen = (a) => a !== null && typeof a === "object" && !Array.isArray(a) && GEN_KEYS.some((k) => Object.prototype.hasOwnProperty.call(a, k));
function genValue(a) {
  if ("ints" in a) {
    const d = a.ints, r = new Rng(d.seed ?? 1); let out;
    if (d.distinct) {
      if (d.hi - d.lo + 1 > 5000000 || d.hi - d.lo + 1 < d.n) throw new Error("distinct needs a range that holds n values and has at most 5,000,000 values");
      const pool = []; for (let v = d.lo; v <= d.hi; v++) pool.push(v);
      for (let i = 0; i < d.n; i++) { const j = i + r.below(pool.length - i); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      out = pool.slice(0, d.n);
    } else { out = []; for (let i = 0; i < d.n; i++) out.push(d.lo + r.below(d.hi - d.lo + 1)); }
    if (d.sorted) out.sort((x, y) => x - y);
    return out;
  }
  if ("str" in a) { const d = a.str, r = new Rng(d.seed ?? 1); let out = ""; for (let i = 0; i < d.n; i++) out += d.alpha[r.below(d.alpha.length)]; return out; }
  if ("seq" in a) { const d = a.seq; return Array.from({ length: d.n }, (_, i) => d.start + i * d.step); }
  if ("rep" in a) { const d = a.rep; return typeof d.v === "string" ? d.v.repeat(d.n) : new Array(d.n).fill(d.v); }
  if ("cat" in a) { const parts = a.cat.map((x) => (isGen(x) ? genValue(x) : x)); return parts.every((x) => typeof x === "string") ? parts.join("") : parts.flat(); }
  if ("grid" in a) { const d = a.grid, r = new Rng(d.seed ?? 1); return Array.from({ length: d.r }, () => Array.from({ length: d.c }, () => (r.below(100) < d.pct ? 1 : 0))); }
  if ("intervals" in a) { const d = a.intervals, r = new Rng(d.seed ?? 1); const out = []; for (let i = 0; i < d.n; i++) { const st = r.below(d.span); out.push([st, st + 1 + r.below(d.maxlen)]); } return out; }
  throw new Error("unknown generator");
}
const fnv = (text) => { let h = 2166136261; for (const b of new TextEncoder().encode(text)) h = Math.imul(h ^ b, 16777619) >>> 0; return h; };

const __ladder = (() => {
  const isNode = (x) => x !== null && typeof x === "object" && "val" in x && "next" in x;
  const needNode = (r) => { if (!isNode(r)) throw new TypeError("expected a list node (or null) but got " + (typeof r === "object" ? JSON.stringify(r) : String(r))); };
  const prepend = (vals, tail) => { let h = tail; for (let i = vals.length - 1; i >= 0; i--) h = new ListNode(vals[i], h); return h; };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const isTag = (a) => a !== null && typeof a === "object" && !Array.isArray(a);

  function decode(a, ctx) {
    if (!isTag(a)) return [a];
    if (isGen(a)) return [genValue(a)];
    const setHead = (h) => { if (!ctx.headSet) { ctx.head = h; ctx.headSet = true; } };
    if (has(a, "ll")) { const h = buildList(a.ll); setHead(h); return [h]; }
    if (has(a, "dl")) { const h = buildDList(a.dl); setHead(h); return [h]; }
    if (has(a, "node")) { const h = buildList(a.node.vals); setHead(h); return [nodeAt(h, a.node.idx)]; }
    if (has(a, "dlnode")) { const h = buildDList(a.dlnode.vals); setHead(h); return [h, nodeAt(h, a.dlnode.idx)]; }
    if (has(a, "y")) {
      const c = buildList(a.y.c), ha = prepend(a.y.a, c), hb = prepend(a.y.b, c);
      setHead(ha); ctx.hasTarget = true; ctx.target = c; return [ha, hb];
    }
    if (has(a, "cyc")) {
      const h = buildList(a.cyc.vals); setHead(h); ctx.hasTarget = true; ctx.target = null;
      if (a.cyc.pos >= 0 && h !== null) {
        let t = h; while (t.next !== null) t = t.next;
        ctx.target = nodeAt(h, a.cyc.pos); t.next = ctx.target;
      }
      return [h];
    }
    if (has(a, "rl")) {
      const rows = a.rl, nodes = rows.map((r) => new RandomNode(r[0]));
      nodes.forEach((n, i) => { if (i + 1 < nodes.length) n.next = nodes[i + 1]; if (rows[i][1] !== null) n.random = nodes[rows[i][1]]; });
      ctx.orig = nodes; const h = nodes[0] ?? null; setHead(h); return [h];
    }
    if (has(a, "fl")) {
      const heads = a.fl.map((col) => { let h = null; for (let i = col.length - 1; i >= 0; i--) h = new FlatNode(col[i], null, h); return h; });
      for (let i = 0; i + 1 < heads.length; i++) heads[i].next = heads[i + 1];
      const h = heads[0] ?? null; setHead(h); return [h];
    }
    if (has(a, "tree")) {
      const root = buildTree(a.tree); ctx.treeRoot = root;
      const stack = root ? [root] : [];
      while (stack.length) { const n = stack.pop(); if (!ctx.tnodes.has(n.val)) ctx.tnodes.set(n.val, n); if (n.left) stack.push(n.left); if (n.right) stack.push(n.right); }
      return [root];
    }
    if (has(a, "guess")) {
      const { n, pick } = a.guess;
      ctx.inject.guess = (num) => (num === pick ? 0 : num > pick ? -1 : 1);
      return [n];
    }
    if (has(a, "tn")) {
      if (!ctx.tnodes.has(a.tn)) throw new Error("test case refers to a node that is not in the tree");
      return [ctx.tnodes.get(a.tn)];
    }
    if (has(a, "graph")) { const start = buildGraph(a.graph); ctx.orig = graphNodes(start); return [start]; }
    return [a];
  }

  function vals(head, attr = "next") {
    const out = [];
    while (head !== null && head !== undefined) { out.push(head.val); head = head[attr]; if (out.length > 10000) throw new Error("cycle detected or list too long"); }
    return out;
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // like `same`, but 3 and 3.0 match and floats may differ by a tiny rounding error; booleans never match numbers
  const close = (a, b) => {
    if (typeof a === "boolean" || typeof b === "boolean") return a === b;
    if (typeof a === "number" && typeof b === "number") return Number.isInteger(a) && Number.isInteger(b) ? a === b : Math.abs(a - b) <= 1e-5 * Math.max(1, Math.abs(b));
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => close(x, b[i]));
    return same(a, b);
  };
  const inorder = (root) => {
    const out = [], stack = []; let cur = root;
    while (stack.length || cur) { while (cur) { stack.push(cur); cur = cur.left; } cur = stack.pop(); out.push(cur.val); cur = cur.right; if (out.length > 100000) throw new Error("tree is too large or has a cycle"); }
    return out;
  };
  // unordered: order of the outer array is ignored; unordered2: order inside inner arrays is ignored too
  const canon = (v, mode) => {
    const rows = v.map((x) => JSON.stringify((mode === "unordered2" || mode === "inner") && Array.isArray(x) ? [...x].sort((p, q) => (JSON.stringify(p) < JSON.stringify(q) ? -1 : 1)) : x));
    return mode === "inner" ? rows : rows.sort();
  };

  function encode(res, exp, ctx) {
    if (res === undefined) res = null;
    if (isTag(exp)) {
      if (has(exp, "ll")) { if (res !== null) needNode(res); const v = vals(res); return [{ ll: v }, same(v, exp.ll), null]; }
      if (has(exp, "dl")) {
        if (res !== null) needNode(res);
        const v = vals(res); let ok = same(v, exp.dl), note = null;
        if (ok) { let prev = null, n = res; while (n !== null) { if ((n.prev ?? null) !== prev) { ok = false; note = "prev pointers are not linked correctly"; break; } prev = n; n = n.next; } }
        return [{ dl: v }, ok, note];
      }
      if (has(exp, "nodeval")) {
        if (res !== null) needNode(res);
        const act = { nodeval: res === null ? null : res.val };
        if (ctx.hasTarget) {
          const ok = res === ctx.target;
          const note = !ok && res !== null && ctx.target !== null && res.val === exp.nodeval ? "return the original node, not a new one" : null;
          return [act, ok, note];
        }
        return [act, act.nodeval === exp.nodeval, null];
      }
      if (has(exp, "bottomlist")) { if (res !== null) needNode(res); const v = vals(res, "bottom"); return [{ bottomlist: v }, same(v, exp.bottomlist), null]; }
      if (has(exp, "rl")) {
        if (res !== null) needNode(res);
        const nodes = []; for (let n = res; n !== null && nodes.length < 10000; n = n.next) nodes.push(n);
        const idx = new Map(nodes.map((x, i) => [x, i]));
        const rows = nodes.map((x) => [x.val, x.random == null ? null : (idx.has(x.random) ? idx.get(x.random) : -1)]);
        const orig = new Set(ctx.orig);
        const shared = nodes.some((x) => orig.has(x) || (x.random != null && orig.has(x.random)));
        return [{ rl: rows }, same(rows, exp.rl) && !shared, shared ? "the copy must not reuse the original nodes" : null];
      }
    }
    if (isTag(exp) && has(exp, "hash")) {
      const body = (ctx.check === "unordered" || ctx.check === "unordered2" || ctx.check === "inner") && Array.isArray(res) ? canon(res, ctx.check) : res;
      const h = fnv(JSON.stringify(body));
      return [{ hash: h }, h === exp.hash, null];
    }
    if (isTag(exp) && has(exp, "tree")) {
      if (res !== null && !(typeof res === "object" && "left" in res && "right" in res)) throw new TypeError("expected a tree node (or null) but got " + (typeof res === "object" ? JSON.stringify(res) : String(res)));
      const v = treeToList(res); return [{ tree: v }, same(v, exp.tree), null];
    }
    if (isTag(exp) && has(exp, "tn")) {
      if (res !== null && !(typeof res === "object" && "left" in res)) throw new TypeError("expected a tree node (or null) but got " + String(res));
      const ok = res !== null && res === ctx.tnodes.get(exp.tn);
      return [{ tn: res === null ? null : res.val }, ok, !ok && res !== null && res.val === exp.tn ? "return the original node, not a new one" : null];
    }
    if (isTag(exp) && has(exp, "graph")) {
      if (res !== null && !(typeof res === "object" && Array.isArray(res.neighbors))) throw new TypeError("expected a graph node (or null) but got " + String(res));
      const adj = graphToAdj(res), orig = new Set(ctx.orig);
      const shared = res !== null && graphNodes(res).some((n) => orig.has(n));
      return [{ graph: adj }, same(adj, exp.graph) && !shared, shared ? "the copy must not reuse the original nodes" : null];
    }
    if (isTag(exp) && has(exp, "anyof")) return [res, exp.anyof.some((x) => close(res, x)), null];
    if (ctx.check === "unordered" || ctx.check === "unordered2" || ctx.check === "inner") {
      if (Array.isArray(res) && Array.isArray(exp)) return [res, same(canon(res, ctx.check), canon(exp, ctx.check)), null];
    }
    if (isNode(res)) res = String(res[Symbol.for("ladder.show")]?.() ?? "[node]");
    return [res, close(res, exp), null];
  }

  const describe = (v) => {
    if (isTag(v)) {
      if (has(v, "ll")) return v.ll.length ? v.ll.join(" -> ") : "empty list";
      if (has(v, "dl")) return v.dl.length ? v.dl.join(" <-> ") : "empty list";
      if (has(v, "nodeval")) return v.nodeval === null ? "null" : "node " + v.nodeval;
      if (has(v, "bottomlist")) return v.bottomlist.join(" v ");
      if (has(v, "rl")) return JSON.stringify(v.rl);
    }
    return JSON.stringify(v === undefined ? null : v);
  };

  function callDesign(getFn, c) {
    let cls;
    try { cls = getFn(); } catch (e) { if (e instanceof ReferenceError) throw new Error("Define a class named " + c.fn); throw e; }
    if (typeof cls !== "function") throw new Error("Define a class named " + c.fn);
    const [ops, argl] = c.args, out = []; let obj = null;
    const camel = (s) => s.replace(/_([a-z0-9])/g, (_, ch) => ch.toUpperCase());
    ops.forEach((op, i) => {
      if (i === 0) { obj = new cls(...argl[0]); out.push(null); return; }
      const name = camel(op);
      if (typeof obj[name] !== "function") throw new Error(c.fn + " has no method " + name);
      const r = obj[name](...argl[i]); out.push(r === undefined ? null : r);
    });
    return [out, same(out, c.expected), null];
  }

  function inplace(res, args, exp) {
    const e = exp.inplace, actual = {}; let ok = true, note = null;
    if ("ret" in e) { actual.ret = res === undefined ? null : res; ok = ok && close(res === undefined ? null : res, e.ret); if ((res === undefined || res === null) && e.ret !== null) note = "Your function returned nothing. This one must return a value."; }
    if ("args0" in e) { const cur = Array.from(args[0]).slice(0, e.args0.length); actual.args0 = cur; ok = ok && same(cur, e.args0); }
    return [{ inplace: actual }, ok, note];
  }
  function bst(res, exp) {
    if (res === undefined) res = null;
    if (res !== null && !(typeof res === "object" && "left" in res && "right" in res)) throw new TypeError("expected a tree node (or null) but got " + (typeof res === "object" ? JSON.stringify(res) : String(res)));
    const seq = inorder(res), want = inorder(buildTree(exp.tree));
    const ordered = seq.every((v, i) => i === 0 || seq[i - 1] < v);
    const note = !ordered ? "the result is not a valid binary search tree" : !same(seq, want) ? "the tree does not contain the right values" : null;
    return [{ tree: treeToList(res) }, ordered && same(seq, want), note];
  }

  function callCase(getFn, c, check) {
    if (check === "design") return callDesign(getFn, c);
    const ctx = { head: null, headSet: false, hasTarget: false, target: null, orig: [], tnodes: new Map(), treeRoot: null, check, inject: {} };
    const args = []; for (const a of c.args) args.push(...decode(a, ctx));
    Object.assign(globalThis, ctx.inject); // helpers the problem provides, such as guess(num)
    let f;
    try { f = getFn(); } catch (e) { if (e instanceof ReferenceError) throw new Error("Define a function named " + c.fn + "(...)"); throw e; }
    if (typeof f !== "function") throw new Error("Define a function named " + c.fn + "(...)");
    let res = f(...args);
    if (check === "inplace") return inplace(res, args, c.expected);
    if (check === "bst") return bst(res, c.expected);
    const none = res === undefined && check !== "head";
    if (check === "head") res = ctx.head;
    const out = encode(res, c.expected, ctx);
    if (none && !out[1] && !out[2]) out[2] = "Your function returned undefined. Did you forget a return statement?";
    return out;
  }

  const api = {
    last: null,
    traceCase(getFn, spec) {
      const [actual, ok, note] = callCase(getFn, spec, spec.check);
      api.last = { actual, ok: !!ok, note };
    },
    /** Runs every case. Each result carries its running time; a case slower than spec.limitMs is a Time Limit Exceeded and stops the run. */
    runTests(getFn, spec, onCase) {
      const limit = spec.limitMs, results = [];
      for (let i = 0; i < spec.tests.length; i++) {
        const t0 = performance.now(); let r;
        try { const [actual, ok, note] = callCase(getFn, { ...spec.tests[i], fn: spec.fn }, spec.check); r = { ok: !!ok, actual, note, error: null }; }
        catch (e) { r = { ok: false, actual: null, note: null, error: (e && e.name ? e.name : "Error") + ": " + (e && e.message ? e.message : e) }; }
        r.ms = Math.round(performance.now() - t0);
        if (limit && r.ms > limit) { r.ok = false; r.tle = true; }
        results.push(r);
        if (onCase) onCase(i, r);
        if (r.tle) break;
      }
      for (let j = results.length; j < spec.tests.length; j++) results.push({ ok: false, actual: null, note: null, error: null, skipped: true, ms: 0 });
      return { results };
    },
  };
  return api;
})();

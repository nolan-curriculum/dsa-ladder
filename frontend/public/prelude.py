# Inbuilt helpers for linked-list practice. Runs before your code and is never traced.
import json as _json
import time as _time


def _chain(node, attr, sep, limit=14):
    parts, seen, cur = [], set(), node
    while cur is not None:
        if id(cur) in seen:
            parts.append("loop to " + repr(cur.val))
            return sep.join(parts)
        if len(parts) >= limit:
            parts.append("...")
            return sep.join(parts)
        seen.add(id(cur))
        parts.append(repr(cur.val))
        cur = getattr(cur, attr)
    parts.append("None")
    return sep.join(parts)


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

    def __repr__(self):
        return _chain(self, "next", " -> ")


class DListNode:
    def __init__(self, val=0, prev=None, next=None):
        self.val = val
        self.prev = prev
        self.next = next

    def __repr__(self):
        return _chain(self, "next", " <-> ")


class RandomNode:
    def __init__(self, val=0, next=None, random=None):
        self.val = val
        self.next = next
        self.random = random

    def __repr__(self):
        return _chain(self, "next", " -> ")


class FlatNode:
    def __init__(self, val=0, next=None, bottom=None):
        self.val = val
        self.next = next
        self.bottom = bottom

    def __repr__(self):
        return _chain(self, "next", " -> ")


def build_list(arr):
    head = None
    for v in reversed(arr):
        head = ListNode(v, head)
    return head


def to_list(head, limit=100000):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
        if len(out) > limit:
            raise ValueError("list is too long or has a cycle")
    return out


def print_list(head):
    print(" -> ".join([str(v) for v in to_list(head)] + ["None"]))


def build_dlist(arr):
    head = tail = None
    for v in arr:
        n = DListNode(v, tail)
        if tail is None:
            head = n
        else:
            tail.next = n
        tail = n
    return head


def to_dlist(head, limit=100000):
    return to_list(head, limit)


def print_dlist(head):
    print(" <-> ".join(["None"] + [str(v) for v in to_list(head)] + ["None"]))


def node_at(head, i):
    for _ in range(i):
        head = head.next
    return head


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

    def __repr__(self):
        return "Tree" + repr(tree_to_list(self))


class Node:
    """Graph node (Clone Graph): a value and a list of neighbours."""

    def __init__(self, val=0, neighbors=None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []

    def __repr__(self):
        return "Node(%r, neighbors=%r)" % (self.val, [n.val for n in self.neighbors])


def build_tree(arr):
    """Level-order list (None for a missing child), like LeetCode -> root node."""
    if not arr or arr[0] is None:
        return None
    root = TreeNode(arr[0])
    queue, i = [root], 1
    qi = 0
    while qi < len(queue) and i < len(arr):
        cur = queue[qi]
        qi += 1
        if i < len(arr) and arr[i] is not None:
            cur.left = TreeNode(arr[i])
            queue.append(cur.left)
        i += 1
        if i < len(arr) and arr[i] is not None:
            cur.right = TreeNode(arr[i])
            queue.append(cur.right)
        i += 1
    return root


def tree_to_list(root, limit=10000):
    """Root node -> level-order list with None for gaps (trailing Nones trimmed)."""
    if root is None:
        return []
    out, queue, qi = [], [root], 0
    while qi < len(queue):
        n = queue[qi]
        qi += 1
        if n is None:
            out.append(None)
            continue
        out.append(n.val)
        queue.append(n.left)
        queue.append(n.right)
        if len(out) > limit:
            raise ValueError("tree is too large or has a cycle")
    while out and out[-1] is None:
        out.pop()
    return out


def print_tree(root):
    print(tree_to_list(root))


def build_graph(adj):
    """Adjacency list (node i+1 has neighbours adj[i]) -> node with value 1, or None."""
    if not adj:
        return None
    nodes = [Node(i + 1) for i in range(len(adj))]
    for i, ns in enumerate(adj):
        nodes[i].neighbors = [nodes[j - 1] for j in ns]
    return nodes[0]


def graph_to_adj(start, limit=10000):
    if start is None:
        return []
    seen, order, q = {id(start): start}, [start], [start]
    while q:
        cur = q.pop(0)
        for nb in cur.neighbors:
            if id(nb) not in seen:
                seen[id(nb)] = nb
                order.append(nb)
                q.append(nb)
                if len(order) > limit:
                    raise ValueError("graph is too large")
    by_val = {}
    for n in order:
        by_val.setdefault(n.val, n)
    return [[nb.val for nb in by_val[v].neighbors] for v in sorted(by_val)]


# ---------------------------------------------------------------- large generated inputs (for Time Limit Exceeded tests)
# The same tiny generator exists in prelude.js, so a test case can say "100,000 random numbers, seed 7" in a few bytes.
_MASK = 0xFFFFFFFF
_GEN_KEYS = ("ints", "str", "seq", "rep", "cat", "grid", "intervals")


class _Rng:
    def __init__(self, seed):
        self.s = (seed * 2654435761 + 12345) & _MASK

    def _next(self):
        self.s = (self.s * 1664525 + 1013904223) & _MASK
        return self.s >> 8

    def below(self, k):
        a = self._next()
        b = self._next()
        return ((a << 24) | b) % k


def _is_gen(a):
    return isinstance(a, dict) and any(k in a for k in _GEN_KEYS)


def _gen(a):
    if "ints" in a:
        d = a["ints"]
        n, lo, hi, r = d["n"], d["lo"], d["hi"], _Rng(d.get("seed", 1))
        if d.get("distinct"):
            if hi - lo + 1 > 5_000_000 or hi - lo + 1 < n:
                raise ValueError("distinct needs a range that holds n values and has at most 5,000,000 values")
            pool = list(range(lo, hi + 1))
            for i in range(n):
                j = i + r.below(len(pool) - i)
                pool[i], pool[j] = pool[j], pool[i]
            out = pool[:n]
        else:
            out = [lo + r.below(hi - lo + 1) for _ in range(n)]
        if d.get("sorted"):
            out.sort()
        return out
    if "str" in a:
        d = a["str"]
        r, alpha = _Rng(d.get("seed", 1)), d["alpha"]
        return "".join(alpha[r.below(len(alpha))] for _ in range(d["n"]))
    if "seq" in a:
        d = a["seq"]
        return [d["start"] + i * d["step"] for i in range(d["n"])]
    if "rep" in a:
        d = a["rep"]
        return d["v"] * d["n"] if isinstance(d["v"], str) else [d["v"]] * d["n"]
    if "cat" in a:
        parts = [_gen(x) if _is_gen(x) else x for x in a["cat"]]
        return "".join(parts) if all(isinstance(x, str) for x in parts) else [y for x in parts for y in x]
    if "grid" in a:
        d = a["grid"]
        r = _Rng(d.get("seed", 1))
        return [[1 if r.below(100) < d["pct"] else 0 for _ in range(d["c"])] for _ in range(d["r"])]
    if "intervals" in a:
        d = a["intervals"]
        r = _Rng(d.get("seed", 1))
        out = []
        for _ in range(d["n"]):
            st = r.below(d["span"])
            out.append([st, st + 1 + r.below(d["maxlen"])])
        return out
    raise ValueError("unknown generator")


def _cj(x):
    return _json.dumps(x, separators=(",", ":"), ensure_ascii=False)


def _fnv(text):
    h = 2166136261
    for b in text.encode("utf-8"):
        h = ((h ^ b) * 16777619) & _MASK
    return h


def _payload(res, check):
    """The text a big answer is checksummed from (order-insensitive answers are put in a fixed order first)."""
    if check in ("unordered", "unordered2", "inner") and isinstance(res, list):
        rows = [(_cj(sorted(x, key=_cj)) if check != "unordered" and isinstance(x, list) else _cj(x)) for x in res]
        if check != "inner":
            rows.sort()
        return _cj(rows)
    return _cj(res)


# ---------------------------------------------------------------- test harness
class _Ctx:
    def __init__(self):
        self.head = None
        self.head_set = False
        self.has_target = False
        self.target = None
        self.orig = []
        self.tnodes = {}
        self.inject = {}
        self.args = []
        self.check = None
        self.tree_root = None


def _set_head(ctx, h):
    if not ctx.head_set:
        ctx.head, ctx.head_set = h, True


def _prepend(vals, tail):
    head = tail
    for v in reversed(vals):
        head = ListNode(v, head)
    return head


def _decode(a, ctx):
    """One spec argument -> list of real arguments."""
    if not isinstance(a, dict):
        return [a]
    if _is_gen(a):
        return [_gen(a)]
    if "ll" in a:
        h = build_list(a["ll"])
        _set_head(ctx, h)
        return [h]
    if "dl" in a:
        h = build_dlist(a["dl"])
        _set_head(ctx, h)
        return [h]
    if "node" in a:
        d = a["node"]
        h = build_list(d["vals"])
        _set_head(ctx, h)
        return [node_at(h, d["idx"])]
    if "dlnode" in a:
        d = a["dlnode"]
        h = build_dlist(d["vals"])
        _set_head(ctx, h)
        return [h, node_at(h, d["idx"])]
    if "y" in a:
        d = a["y"]
        c = build_list(d["c"])
        ha, hb = _prepend(d["a"], c), _prepend(d["b"], c)
        _set_head(ctx, ha)
        ctx.has_target, ctx.target = True, c
        return [ha, hb]
    if "cyc" in a:
        d = a["cyc"]
        h = build_list(d["vals"])
        _set_head(ctx, h)
        ctx.has_target, ctx.target = True, None
        if d["pos"] >= 0 and h is not None:
            tail = h
            while tail.next is not None:
                tail = tail.next
            ctx.target = node_at(h, d["pos"])
            tail.next = ctx.target
        return [h]
    if "rl" in a:
        rows = a["rl"]
        nodes = [RandomNode(r[0]) for r in rows]
        for i, n in enumerate(nodes):
            if i + 1 < len(nodes):
                n.next = nodes[i + 1]
            if rows[i][1] is not None:
                n.random = nodes[rows[i][1]]
        ctx.orig = nodes
        h = nodes[0] if nodes else None
        _set_head(ctx, h)
        return [h]
    if "fl" in a:
        heads = []
        for col in a["fl"]:
            h = None
            for v in reversed(col):
                h = FlatNode(v, None, h)
            heads.append(h)
        for i in range(len(heads) - 1):
            heads[i].next = heads[i + 1]
        h = heads[0] if heads else None
        _set_head(ctx, h)
        return [h]
    if "tree" in a:
        root = build_tree(a["tree"])
        ctx.tree_root = root
        stack = [root] if root is not None else []
        while stack:
            n = stack.pop()
            ctx.tnodes.setdefault(n.val, n)
            stack.extend(c for c in (n.left, n.right) if c is not None)
        return [root]
    if "guess" in a:
        n, pick = a["guess"]["n"], a["guess"]["pick"]

        def guess(num):
            return 0 if num == pick else (-1 if num > pick else 1)

        ctx.inject["guess"] = guess
        return [n]
    if "tn" in a:
        if a["tn"] not in ctx.tnodes:
            raise ValueError("test case refers to a node that is not in the tree")
        return [ctx.tnodes[a["tn"]]]
    if "graph" in a:
        start = build_graph(a["graph"])
        ctx.orig = []
        stack, seen = ([start] if start is not None else []), set()
        while stack:
            n = stack.pop()
            if id(n) in seen:
                continue
            seen.add(id(n))
            ctx.orig.append(n)
            stack.extend(n.neighbors)
        return [start]
    return [a]


def _vals(head, attr="next"):
    out = []
    while head is not None:
        out.append(head.val)
        head = getattr(head, attr, None)
        if len(out) > 10000:
            raise ValueError("cycle detected or list too long")
    return out


def _need_node(res):
    if not (hasattr(res, "val") and hasattr(res, "next")):
        raise TypeError("expected a list node (or None) but got %r" % (res,))


def _encode(res, exp, ctx):
    """-> (actual in tagged form, ok, note)"""
    if isinstance(exp, dict):
        if "ll" in exp:
            if res is not None:
                _need_node(res)
            v = _vals(res)
            return {"ll": v}, v == exp["ll"], None
        if "dl" in exp:
            if res is not None:
                _need_node(res)
            v = _vals(res)
            ok, note = v == exp["dl"], None
            if ok:
                prev, n = None, res
                while n is not None:
                    if getattr(n, "prev", None) is not prev:
                        ok, note = False, "prev pointers are not linked correctly"
                        break
                    prev, n = n, n.next
            return {"dl": v}, ok, note
        if "nodeval" in exp:
            if res is not None:
                _need_node(res)
            act = {"nodeval": None if res is None else res.val}
            if ctx.has_target:
                ok = res is ctx.target
                note = None
                if not ok and res is not None and ctx.target is not None and res.val == exp["nodeval"]:
                    note = "return the original node, not a new one"
                return act, ok, note
            return act, act["nodeval"] == exp["nodeval"], None
        if "bottomlist" in exp:
            if res is not None:
                _need_node(res)
            v = _vals(res, "bottom")
            return {"bottomlist": v}, v == exp["bottomlist"], None
        if "rl" in exp:
            if res is not None:
                _need_node(res)
            nodes, n = [], res
            while n is not None and len(nodes) < 10000:
                nodes.append(n)
                n = n.next
            idx = {id(x): i for i, x in enumerate(nodes)}
            rows = []
            for x in nodes:
                r = getattr(x, "random", None)
                rows.append([x.val, None if r is None else idx.get(id(r), -1)])
            orig = {id(x) for x in ctx.orig}
            shared = any(id(x) in orig for x in nodes) or any(
                getattr(x, "random", None) is not None and id(x.random) in orig for x in nodes)
            note = "the copy must not reuse the original nodes" if shared else None
            return {"rl": rows}, rows == exp["rl"] and not shared, note
    if isinstance(exp, dict) and "hash" in exp:
        if isinstance(res, tuple):
            res = list(res)
        h = _fnv(_payload(res, ctx.check))
        return {"hash": h}, h == exp["hash"], None
    if isinstance(exp, dict) and "tree" in exp:
        if res is not None and not (hasattr(res, "left") and hasattr(res, "right")):
            raise TypeError("expected a tree node (or None) but got %r" % (res,))
        v = tree_to_list(res)
        return {"tree": v}, v == exp["tree"], None
    if isinstance(exp, dict) and "tn" in exp:
        if res is not None and not hasattr(res, "left"):
            raise TypeError("expected a tree node (or None) but got %r" % (res,))
        act = {"tn": None if res is None else res.val}
        ok = res is not None and res is ctx.tnodes.get(exp["tn"])
        note = None
        if not ok and res is not None and res.val == exp["tn"]:
            note = "return the original node, not a new one"
        return act, ok, note
    if isinstance(exp, dict) and "graph" in exp:
        if res is not None and not hasattr(res, "neighbors"):
            raise TypeError("expected a graph node (or None) but got %r" % (res,))
        adj = graph_to_adj(res)
        orig = {id(x) for x in ctx.orig}
        shared = res is not None and (id(res) in orig or any(id(n) in orig for n in _graph_nodes(res)))
        return {"graph": adj}, adj == exp["graph"] and not shared, "the copy must not reuse the original nodes" if shared else None
    if isinstance(exp, dict) and "anyof" in exp:
        return res, any(_same(res, x) for x in exp["anyof"]), None
    if isinstance(res, tuple):
        res = list(res)
    if ctx.check in ("unordered", "unordered2", "inner") and isinstance(res, list) and isinstance(exp, list):
        return res, _canon(res, ctx.check) == _canon(exp, ctx.check), None
    if hasattr(res, "val") and hasattr(res, "next"):
        res = repr(res)
    ok = _same(res, exp)
    return res, ok, None


def _same(a, b):
    """Equality that treats 3 and 3.0 alike and allows a tiny rounding error between floats, but never mixes bool and int."""
    if isinstance(a, bool) or isinstance(b, bool):
        return isinstance(a, bool) and isinstance(b, bool) and a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        if isinstance(a, float) or isinstance(b, float):
            return abs(a - b) <= 1e-5 * max(1.0, abs(b))
        return a == b
    if isinstance(a, (list, tuple)) and isinstance(b, (list, tuple)):
        return len(a) == len(b) and all(_same(x, y) for x, y in zip(a, b))
    return a == b


def _inorder(root):
    out, stack, cur = [], [], root
    while stack or cur is not None:
        while cur is not None:
            stack.append(cur)
            cur = cur.left
        cur = stack.pop()
        out.append(cur.val)
        cur = cur.right
        if len(out) > 100000:
            raise ValueError("tree is too large or has a cycle")
    return out


def _graph_nodes(start):
    seen, out, stack = set(), [], [start]
    while stack:
        n = stack.pop()
        if id(n) in seen:
            continue
        seen.add(id(n))
        out.append(n)
        stack.extend(n.neighbors)
    return out


def _canon(v, mode):
    """unordered: order of the outer list is ignored. unordered2: inner lists are ignored too."""
    if not isinstance(v, list):
        return v
    inner = [(sorted(x, key=_json.dumps) if mode in ("unordered2", "inner") and isinstance(x, list) else x) for x in v]
    return [_json.dumps(x) for x in inner] if mode == "inner" else sorted(_json.dumps(x) for x in inner)


def _describe(v):
    if isinstance(v, dict):
        if "ll" in v:
            return " -> ".join(str(x) for x in v["ll"]) if v["ll"] else "empty list"
        if "dl" in v:
            return " <-> ".join(str(x) for x in v["dl"]) if v["dl"] else "empty list"
        if "nodeval" in v:
            return "null" if v["nodeval"] is None else "node " + str(v["nodeval"])
        if "bottomlist" in v:
            return " v ".join(str(x) for x in v["bottomlist"])
        if "rl" in v:
            return str(v["rl"])
    return _json.dumps(v, default=repr)


def _call_design(g, cls_name, case):
    """Class-design problems: args = [operation names, argument lists]; the result is the list of return values."""
    cls = g.get(cls_name)
    if not isinstance(cls, type):
        raise NameError("Define a class named %s" % cls_name)
    ops, argl = case["args"]
    obj, out = None, []
    for i, (op, a) in enumerate(zip(ops, argl)):
        if i == 0:
            if op != cls_name:
                raise ValueError("the first operation must be the constructor %s" % cls_name)
            obj = cls(*a)
            out.append(None)
            continue
        m = getattr(obj, op, None)
        if not callable(m):
            raise AttributeError("%s has no method %s" % (cls_name, op))
        r = m(*a)
        out.append(r)
    return out


def _inplace(res, args, exp):
    """The function edits its first argument in place. Checks the return value and/or the first k items of that argument."""
    e, actual, ok, note = exp["inplace"], {}, True, None
    if "ret" in e:
        actual["ret"] = res
        ok = ok and _same(res, e["ret"])
        if res is None and e["ret"] is not None:
            note = "Your function returned None. This one must return a value."
    if "args0" in e:
        cur = list(args[0])[: len(e["args0"])]
        actual["args0"] = cur
        ok = ok and cur == e["args0"]
    return {"inplace": actual}, ok, note


def _bst(res, exp):
    """Any valid answer is accepted: a proper BST that holds exactly the expected values."""
    if res is not None and not (hasattr(res, "left") and hasattr(res, "right")):
        raise TypeError("expected a tree node (or None) but got %r" % (res,))
    seq = _inorder(res)
    ordered = all(seq[i] < seq[i + 1] for i in range(len(seq) - 1))
    want = _inorder(build_tree(exp["tree"]))
    note = None if ordered else "the result is not a valid binary search tree"
    if ordered and seq != want:
        note = "the tree does not contain the right values"
    return {"tree": tree_to_list(res)}, ordered and seq == want, note


def _call_case(g, fn, case, check):
    ctx = _Ctx()
    ctx.check = check
    if check == "design":
        res = _call_design(g, fn, case)
        return res, res == case["expected"], None
    args = []
    for a in case["args"]:
        args.extend(_decode(a, ctx))
    ctx.args = args
    g.update(ctx.inject)  # helpers the problem provides, such as guess(num)
    f = g.get(fn)
    if not callable(f):
        raise NameError("Define a function named %s(...)" % fn)
    res = f(*args)
    if check == "inplace":
        return _inplace(res, args, case["expected"])
    if check == "bst":
        return _bst(res, case["expected"])
    returned_none = res is None and check != "head"
    if check == "head":
        res = ctx.head
    actual, ok, note = _encode(res, case["expected"], ctx)
    if returned_none and not ok and note is None:
        note = "Your function returned None. Did you forget a return statement?"
    return actual, ok, note


def trace_case(g, spec_json):
    """Run one case (used by Run and the line-by-line debugger). Returns a structured result."""
    spec = _json.loads(spec_json)
    actual, ok, note = _call_case(g, spec["fn"], spec, spec.get("check"))
    return {"actual": actual, "ok": bool(ok), "note": note}


def run_tests(g, spec_json, on_case=None):
    """Runs every case. Each result carries its running time. A case slower than spec["limitMs"] is a Time Limit Exceeded and stops the run."""
    spec = _json.loads(spec_json)
    limit, tests, results = spec.get("limitMs"), spec["tests"], []
    for i, case in enumerate(tests):
        t0 = _time.perf_counter()
        try:
            actual, ok, note = _call_case(g, spec["fn"], case, spec.get("check"))
            r = {"ok": bool(ok), "actual": actual, "note": note, "error": None}
        except Exception as e:
            r = {"ok": False, "actual": None, "note": None, "error": "%s: %s" % (type(e).__name__, e)}
        r["ms"] = int((_time.perf_counter() - t0) * 1000)
        if limit and r["ms"] > limit:
            r["ok"], r["tle"] = False, True
        results.append(r)
        if on_case:
            on_case(i, r)
        if r.get("tle"):
            break
    for _ in range(len(results), len(tests)):
        results.append({"ok": False, "actual": None, "note": None, "error": None, "skipped": True, "ms": 0})
    return {"results": results}

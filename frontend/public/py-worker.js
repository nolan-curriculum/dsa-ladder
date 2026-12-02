// Classic Web Worker: loads Pyodide and traces user code line by line.
const BASE = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
importScripts(BASE + "pyodide.js");

const TRACER = `
import sys, json, io, types

PUBLIC = ["ListNode", "DListNode", "RandomNode", "FlatNode", "build_list", "to_list", "print_list",
          "build_dlist", "to_dlist", "print_dlist", "node_at",
          "TreeNode", "Node", "build_tree", "tree_to_list", "print_tree", "build_graph", "graph_to_adj"]

def make_globals():
    # The prelude lives in its own namespace so user code that redefines ListNode cannot break the helpers.
    pg = {"__name__": "ladder_prelude"}
    exec(compile(PRELUDE_SRC, "<prelude>", "exec"), pg)
    g = {"__name__": "__main__"}
    for k in PUBLIC:
        g[k] = pg[k]
    return g, pg

def user_line(e):
    line, tb = None, e.__traceback__
    while tb is not None:
        if tb.tb_frame.f_code.co_filename == "<user>":
            line = tb.tb_lineno
        tb = tb.tb_next
    return line

def run_trace(src, case_json="", max_steps=3000):
    steps = []
    buf = io.StringIO()
    err = None
    case_res = None

    def fmt(v):
        try:
            r = repr(v)
        except Exception:
            r = "<unrepresentable>"
        return r if len(r) < 200 else r[:197] + "..."

    def call_stack(frame):
        names, f = [], frame
        while f is not None:
            if f.f_code.co_filename == "<user>":
                n = f.f_code.co_name
                names.append("main" if n == "<module>" else n)
            f = f.f_back
        return names[::-1]

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != "<user>":
            return None
        if event == "call":
            return tracer
        if event in ("line", "return"):
            if len(steps) >= max_steps:
                raise RuntimeError("Trace limit reached (%d steps). Possible infinite loop." % max_steps)
            loc = {}
            for k, v in frame.f_locals.items():
                if k.startswith("__") or isinstance(v, (types.FunctionType, types.ModuleType, type)):
                    continue
                loc[k] = fmt(v)
            steps.append({
                "line": frame.f_lineno,
                "event": event,
                "stack": call_stack(frame),
                "vars": loc,
                "ret": fmt(arg) if event == "return" else None,
                "out": len(buf.getvalue()),
            })
        return tracer

    old_out = sys.stdout
    sys.stdout = buf
    try:
        g, pg = make_globals()
        code = compile(src, "<user>", "exec")
        sys.settrace(tracer)
        try:
            exec(code, g)
            if case_json:
                case_res = pg["trace_case"](g, case_json)
        finally:
            sys.settrace(None)
    except SyntaxError as e:
        err = {"msg": "SyntaxError: %s" % e.msg, "line": e.lineno}
    except BaseException as e:
        err = {"msg": "%s: %s" % (type(e).__name__, e), "line": user_line(e)}
    finally:
        sys.stdout = old_out
    return json.dumps({"steps": steps, "out": buf.getvalue(), "error": err, "caseResult": case_res}, default=repr)

def run_tests_py(src, spec_json, run_id=0):
    buf = io.StringIO()
    old_out = sys.stdout
    sys.stdout = buf
    err, results = None, []
    try:
        g, pg = make_globals()
        exec(compile(src, "<user>", "exec"), g)
        def on_case(i, r):
            # tell the page about every finished case, so it can tell "slow" apart from "stuck"
            try:
                import js
                js.ladderProgress(run_id, i, json.dumps(r, default=repr))
            except Exception:
                pass
        results = pg["run_tests"](g, spec_json, on_case)["results"]
    except SyntaxError as e:
        err = {"msg": "SyntaxError: %s" % e.msg, "line": e.lineno}
    except BaseException as e:
        err = {"msg": "%s: %s" % (type(e).__name__, e), "line": user_line(e)}
    finally:
        sys.stdout = old_out
    return json.dumps({"error": err, "out": buf.getvalue(), "results": results}, default=repr)
`;

let ready = loadPyodide({ indexURL: BASE }).then(async (py) => {
  const pre = await (await fetch("/prelude.py")).text();
  py.globals.set("PRELUDE_SRC", pre);
  py.runPython(TRACER);
  return py;
});
ready.then(() => postMessage({ type: "ready" })).catch((e) => postMessage({ type: "fatal", message: String(e) }));

self.ladderProgress = (id, i, json) => postMessage({ type: "progress", id, i, result: JSON.parse(json) });

onmessage = async (e) => {
  const { id, kind, src, spec } = e.data;
  try {
    const py = await ready;
    py.globals.set("USER_SRC", src);
    py.globals.set("SPEC_JSON", spec ? JSON.stringify(spec) : "");
    py.globals.set("RUN_ID", id);
    const call = kind === "tests" ? "run_tests_py(USER_SRC, SPEC_JSON, RUN_ID)" : "run_trace(USER_SRC, SPEC_JSON)";
    postMessage({ type: "result", id, data: JSON.parse(py.runPython(call)) });
  } catch (err) {
    postMessage({ type: "fatal", id, message: String(err) });
  }
};

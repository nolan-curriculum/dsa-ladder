// Runs user Python in-browser (Pyodide) and records every executed line + local variables.
const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";

const TRACER_PY = `
import sys, json, io, types

def run_trace(src, max_steps=3000):
    steps = []
    buf = io.StringIO()
    err = None

    def fmt(v):
        try:
            r = repr(v)
        except Exception:
            r = "<unrepresentable>"
        return r if len(r) < 160 else r[:157] + "..."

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
                raise RuntimeError("Trace limit reached (%d steps) - infinite loop?" % max_steps)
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
        code = compile(src, "<user>", "exec")
        sys.settrace(tracer)
        try:
            exec(code, {"__name__": "__main__"})
        finally:
            sys.settrace(None)
    except SyntaxError as e:
        err = {"msg": "SyntaxError: %s" % e.msg, "line": e.lineno}
    except BaseException as e:
        line, tb = None, e.__traceback__
        while tb is not None:
            if tb.tb_frame.f_code.co_filename == "<user>":
                line = tb.tb_lineno
            tb = tb.tb_next
        err = {"msg": "%s: %s" % (type(e).__name__, e), "line": line}
    finally:
        sys.stdout = old_out
    return json.dumps({"steps": steps, "out": buf.getvalue(), "error": err})
`;

let _pyPromise = null;
function loadPython() {
  if (_pyPromise) return _pyPromise;
  _pyPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = PYODIDE_URL + "pyodide.js";
    s.onload = async () => {
      try {
        const py = await loadPyodide({ indexURL: PYODIDE_URL });
        py.runPython(TRACER_PY);
        resolve(py);
      } catch (e) { _pyPromise = null; reject(e); }
    };
    s.onerror = () => { _pyPromise = null; reject(new Error("Could not download the Python runtime (check your internet connection).")); };
    document.head.appendChild(s);
  });
  return _pyPromise;
}

async function traceCode(src) {
  const py = await loadPython();
  py.globals.set("USER_SRC", src);
  const json = py.runPython("run_trace(USER_SRC)");
  return JSON.parse(json);
}

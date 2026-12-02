import PRELUDE from "./prelude.js?raw";
import type { SpecJson, TestReport } from "./spec";

const IDENT = /^[A-Za-z_$][\w$]*$/;

/** Runs the user's code (uninstrumented) and checks it against every test case. */
export function runJsTests(src: string, spec: SpecJson, onCase?: (i: number, r: TestReport["results"][number]) => void): TestReport {
  let out = "";
  const log = (...a: unknown[]) => { out += a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" ") + "\n"; };
  const cons = { log, info: log, warn: log, error: log, debug: log };
  if (!IDENT.test(spec.fn)) return { error: { msg: "Invalid function name", line: null }, out, results: [] };
  try {
    // user code runs in an inner function so it can redeclare helper names (e.g. its own ListNode)
    const body = `${PRELUDE}\n;return (function(){\n${src}\n;return __ladder.runTests(() => ${spec.fn}, ${JSON.stringify(spec)}, __onCase);\n})();`;
    const res = new Function("console", "__onCase", body)(cons, onCase) as { results: TestReport["results"] };
    return { error: null, out, results: res.results, limitMs: spec.limitMs };
  } catch (e) {
    const err = e as Error;
    return { error: { msg: `${err.name}: ${err.message}`, line: null }, out, results: [] };
  }
}

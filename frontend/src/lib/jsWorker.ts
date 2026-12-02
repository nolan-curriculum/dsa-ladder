import { runJsTrace } from "./jsTrace";
import { runJsTests } from "./jsTests";

// Always answer, even when something unexpected goes wrong, so the page never waits for a worker that died quietly.
self.onmessage = (e: MessageEvent<{ id: number; kind: "trace" | "tests"; src: string; spec?: any }>) => {
  const { id, kind, src, spec } = e.data;
  const reply = (m: unknown) => (self as unknown as Worker).postMessage(m);
  try {
    const data = kind === "tests" ? runJsTests(src, spec, (i, result) => reply({ id, type: "progress", i, result })) : runJsTrace(src, spec);
    try { reply({ id, type: "result", data }); }
    catch { reply({ id, type: "result", data: JSON.parse(JSON.stringify(data, (_k, v) => (typeof v === "bigint" ? String(v) : typeof v === "function" || typeof v === "symbol" ? String(v) : v))) }); } // values that can't be copied between threads
  } catch (err) {
    reply({ id, type: "error", message: (err as Error)?.message ?? String(err) });
  }
};

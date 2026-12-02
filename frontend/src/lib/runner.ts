import { timedOutReport, type CaseResult, type SpecJson, type TestReport } from "./spec";
export type { TestReport } from "./spec";

export interface TraceStep {
  line: number; event: "line" | "return"; stack: string[];
  vars: Record<string, string>; ret: string | null; out: number;
}
export interface TraceResult {
  steps: TraceStep[]; out: string; error: { msg: string; line: number | null } | null;
  caseResult?: { ok: boolean; actual: unknown; note: string | null } | null;
}

type RunnerState = "idle" | "loading" | "ready" | "failed";

class Runner {
  private worker: Worker | null = null;
  private seq = 0;
  state: RunnerState = "idle";
  private listeners = new Set<() => void>();
  private readyPromise: Promise<void> | null = null;

  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; };
  private set(s: RunnerState) { this.state = s; this.listeners.forEach((l) => l()); }

  /** Start downloading the Python runtime in the background. */
  warm() { if (!this.worker) this.spawn(); }

  private spawn() {
    this.worker?.terminate();
    this.set("loading");
    const w = new Worker("/py-worker.js");
    this.worker = w;
    this.readyPromise = new Promise<void>((resolve, reject) => {
      const onMsg = (e: MessageEvent) => {
        if (e.data.type === "ready") { this.set("ready"); w.removeEventListener("message", onMsg); resolve(); }
        else if (e.data.type === "fatal" && e.data.id === undefined) { this.set("failed"); reject(new Error(e.data.message)); }
      };
      w.addEventListener("message", onMsg);
      w.addEventListener("error", () => { this.set("failed"); reject(new Error("Python runtime failed to load. Check your connection.")); });
    });
    this.readyPromise.catch(() => {});
  }

  run(src: string, caseSpec?: unknown): Promise<TraceResult> { return this.call<TraceResult>("trace", src, caseSpec); }
  runTests(src: string, spec: SpecJson): Promise<TestReport> { return this.callTests(src, spec); }

  /**
   * Runs the tests and listens to the progress the worker reports after every test. If one test never finishes
   * (a stuck or very slow solution) the worker is stopped and that test is reported as Time Limit Exceeded.
   */
  private async callTests(src: string, spec: SpecJson): Promise<TestReport> {
    if (!this.worker) this.spawn();
    await this.readyPromise;
    const w = this.worker!;
    const id = ++this.seq, limit = spec.limitMs ?? 0;
    const finished: CaseResult[] = [];
    return new Promise<TestReport>((resolve, reject) => {
      let timer: ReturnType<typeof setTimeout>;
      const arm = () => { clearTimeout(timer); timer = setTimeout(stuck, (limit || 20000) + 2500); };
      const stuck = () => {
        w.removeEventListener("message", onMsg);
        this.worker = null; this.spawn();   // stop the runaway code and boot a fresh interpreter
        if (limit) resolve(timedOutReport(finished, spec.tests.length, limit));
        else reject(new Error("Execution timed out."));
      };
      const onMsg = (e: MessageEvent) => {
        if (e.data.id !== id) return;
        if (e.data.type === "progress") { finished[e.data.i] = e.data.result; arm(); return; }
        clearTimeout(timer); w.removeEventListener("message", onMsg);
        e.data.type === "result" ? resolve({ ...e.data.data, limitMs: limit || undefined }) : reject(new Error(e.data.message));
      };
      w.addEventListener("message", onMsg);
      arm();
      w.postMessage({ id, kind: "tests", src, spec });
    });
  }

  private async call<T>(kind: "trace" | "tests", src: string, spec?: unknown, timeoutMs = 15000): Promise<T> {
    if (!this.worker) this.spawn();
    await this.readyPromise;
    const w = this.worker!;
    const id = ++this.seq;
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        w.removeEventListener("message", onMsg);
        this.worker = null; this.spawn(); // kill runaway code, boot a fresh interpreter
        reject(new Error("Execution timed out after " + timeoutMs / 1000 + "s."));
      }, timeoutMs);
      const onMsg = (e: MessageEvent) => {
        if (e.data.id !== id) return;
        clearTimeout(timer); w.removeEventListener("message", onMsg);
        e.data.type === "result" ? resolve(e.data.data) : reject(new Error(e.data.message));
      };
      w.addEventListener("message", onMsg);
      w.postMessage({ id, kind, src, spec });
    });
  }
}
export const runner = new Runner();

export type Lang = "python" | "javascript";

/** JavaScript runs in a throw-away module worker: instant start, and the worker is killed on timeout/finish. */
function jsOnce<T>(kind: "trace" | "tests", src: string, spec: unknown, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    let w: Worker;
    try { w = new Worker(new URL("./jsWorker.ts", import.meta.url), { type: "module" }); }
    catch (e) { reject(new WorkerStartError((e as Error).message)); return; }
    const done = () => { clearTimeout(timer); w.terminate(); };
    const timer = setTimeout(() => { done(); reject(new Error("Execution timed out after " + timeoutMs / 1000 + "s (infinite loop?).")); }, timeoutMs);
    w.onmessage = (e) => { done(); e.data.type === "error" ? reject(new Error(e.data.message)) : resolve(e.data.data); };
    // an error event with no message means the worker script itself could not be loaded (not that your code threw)
    w.onerror = (e) => { done(); e.preventDefault(); reject(e.message ? new Error(e.message) : new WorkerStartError(e.filename ? `could not load ${e.filename}` : "the worker script did not load")); };
    w.onmessageerror = () => { done(); reject(new Error("The result could not be sent back from the JavaScript worker.")); };
    w.postMessage({ id: 1, kind, src, spec });
  });
}
class WorkerStartError extends Error {}

async function jsCall<T>(kind: "trace" | "tests", src: string, spec: unknown, timeoutMs: number): Promise<T> {
  try { return await jsOnce<T>(kind, src, spec, timeoutMs); }
  catch (e) {
    if (!(e instanceof WorkerStartError)) throw e;
    await new Promise((r) => setTimeout(r, 400)); // the dev server may have just finished re-bundling: try once more
    try { return await jsOnce<T>(kind, src, spec, timeoutMs); }
    catch (e2) {
      if (e2 instanceof WorkerStartError) throw new Error(`The JavaScript runner could not start (${e2.message}). Reload the page (Cmd/Ctrl+Shift+R). If it keeps happening, restart npm run dev.`);
      throw e2;
    }
  }
}
export const runJavaScript = (src: string, caseSpec?: unknown) => jsCall<TraceResult>("trace", src, caseSpec, 10000);
export function runJavaScriptTests(src: string, spec: SpecJson): Promise<TestReport> {
  const limit = spec.limitMs ?? 0, total = spec.tests.length;
  const attempt = () => new Promise<TestReport>((resolve, reject) => {
    let w: Worker;
    try { w = new Worker(new URL("./jsWorker.ts", import.meta.url), { type: "module" }); }
    catch (e) { reject(new WorkerStartError((e as Error).message)); return; }
    const finished: CaseResult[] = [];
    let timer: ReturnType<typeof setTimeout>;
    const done = () => { clearTimeout(timer); w.terminate(); };
    // a test that never finishes is a Time Limit Exceeded: stop the worker and report it
    const arm = () => { clearTimeout(timer); timer = setTimeout(() => { done(); if (limit) resolve(timedOutReport(finished, total, limit)); else reject(new Error("Execution timed out after 15s (infinite loop?).")); }, (limit || 15000) + 2000); };
    w.onmessage = (e) => {
      if (e.data.type === "progress") { finished[e.data.i] = e.data.result; arm(); return; }
      done(); e.data.type === "error" ? reject(new Error(e.data.message)) : resolve(e.data.data);
    };
    w.onerror = (e) => { done(); e.preventDefault(); reject(e.message ? new Error(e.message) : new WorkerStartError(e.filename ? `could not load ${e.filename}` : "the worker script did not load")); };
    w.onmessageerror = () => { done(); reject(new Error("The result could not be sent back from the JavaScript worker.")); };
    arm();
    w.postMessage({ id: 1, kind: "tests", src, spec });
  });
  return (async () => {
    try { return await attempt(); }
    catch (e) {
      if (!(e instanceof WorkerStartError)) throw e;
      await new Promise((r) => setTimeout(r, 400));
      try { return await attempt(); }
      catch (e2) {
        if (e2 instanceof WorkerStartError) throw new Error(`The JavaScript runner could not start (${e2.message}). Reload the page (Cmd/Ctrl+Shift+R). If it keeps happening, restart npm run dev.`);
        throw e2;
      }
    }
  })();
}

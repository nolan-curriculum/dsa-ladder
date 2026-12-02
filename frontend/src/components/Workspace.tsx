import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Play, Pause, SkipBack, StepBack, StepForward, RotateCcw, Bug, X, Loader2, ListChecks, Check, CircleX, Plus, Trash2, ChevronDown, ChevronUp, Send, Timer, Minus, Ban } from "lucide-react";
import CaseForm from "./CaseForm";
import Value from "./Value";
import ResultCard from "./ResultCard";
import CodeEditor from "./CodeEditor";
import { runner, runJavaScript, runJavaScriptTests, type Lang, type TraceResult } from "../lib/runner";
import { argSlots, kindOf, type Case, type SpecJson, type StoredCase, type TestReport } from "../lib/spec";
import type { ProblemSpec } from "../data/curriculum";
import { useProgress } from "../store";

interface Props {
  code: string;
  onCodeChange: (v: string) => void;
  starter: string;
  lang: Lang;
  onLang: (l: Lang) => void;
  fileBase?: string;
  /** language-specific test spec (function name already resolved) */
  spec?: SpecJson;
  /** raw problem spec (parameter names + built-in tests) used to build the custom-case form */
  rawSpec?: ProblemSpec;
  problemId?: string;
  /** Assignment mode: the "Run tests" button becomes "Submit". It runs the tests, then hands the report over so it can be sent in. */
  submitMode?: { onSubmit: (report: TestReport, builtinCount: number) => Promise<void> };
}

type Tab = "variables" | "stack" | "output" | "tests";
const SPEEDS = [0.5, 1, 2, 4];
const NO_CASES: StoredCase[] = [];

export default function Workspace({ code, onCodeChange, starter, lang, onLang, fileBase = "solution", spec: baseSpec, rawSpec, problemId, submitMode }: Props) {
  const fileName = fileBase + (lang === "python" ? ".py" : ".js");
  const rt = useSyncExternalStore(runner.subscribe, () => runner.state);
  const { statusOf, setStatus, data, addCustom, removeCustom } = useProgress();
  const custom = (problemId && data.custom[problemId]) || NO_CASES;
  const builtinCount = baseSpec?.tests.length ?? 0;
  // built-in cases followed by the learner's own
  const spec = useMemo<SpecJson | undefined>(
    () => (baseSpec ? { ...baseSpec, tests: [...baseSpec.tests, ...custom.map((c): Case => ({ args: c.args, expected: c.expected }))] } : undefined),
    [baseSpec, custom],
  );
  const noExp = (n: number) => n >= builtinCount && !!custom[n - builtinCount]?.noExpected;
  const [adding, setAdding] = useState(false);
  const [pasteNote, setPasteNote] = useState(false);
  const noteTimer = useRef<number | undefined>(undefined);
  const flashBlocked = useCallback(() => { setPasteNote(true); window.clearTimeout(noteTimer.current); noteTimer.current = window.setTimeout(() => setPasteNote(false), 3500); }, []);
  const [busy, setBusy] = useState<null | "run" | "debug" | "tests">(null);
  const [trace, setTrace] = useState<TraceResult | null>(null);
  const [report, setReport] = useState<TestReport | null>(null);
  const [fatal, setFatal] = useState<string | null>(null);
  const [debugging, setDebugging] = useState(false);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [tab, setTab] = useState<Tab>("variables");
  const [caseIdx, setCaseIdx] = useState(0);
  const [ranCase, setRanCase] = useState<number | null>(null);
  const codeAtRun = useRef(code);
  const wsRef = useRef<HTMLDivElement>(null);
  const [panelH, setPanelH] = useState<number>(() => { try { const v = Number(localStorage.getItem("ladder-panel-h")); return Number.isFinite(v) && v >= 42 ? v : 300; } catch { return 300; } });
  const [dragging, setDragging] = useState(false);
  const lastOpenH = useRef(300);
  useEffect(() => { try { localStorage.setItem("ladder-panel-h", String(Math.round(panelH))); } catch { /* ignore */ } if (panelH > 60) lastOpenH.current = panelH; }, [panelH]);
  const minimized = panelH <= 60;
  const startResize = (e: React.PointerEvent) => {
    e.preventDefault();
    const box = wsRef.current; if (!box) return;
    setDragging(true);
    const move = (ev: PointerEvent) => {
      const r = box.getBoundingClientRect();
      setPanelH(Math.max(42, Math.min(r.bottom - ev.clientY, r.height - 170)));
    };
    const up = () => { setDragging(false); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  useEffect(() => { setReport(null); setTrace(null); setDebugging(false); setCaseIdx(0); }, [custom.length]);

  useEffect(() => { if (lang === "python") runner.warm(); }, [lang]);
  useEffect(() => { setTrace(null); setReport(null); setDebugging(false); setPlaying(false); setFatal(null); }, [lang, problemId]);

  const stepsLen = trace?.steps.length ?? 0;
  const step = trace && debugging ? trace.steps[Math.min(i, stepsLen - 1)] : null;
  const prev = trace && debugging && i > 0 ? trace.steps[i - 1] : null;
  const caseCount = spec?.tests.length ?? 0;

  const run = useCallback(async (mode: "run" | "debug", idx = caseIdx) => {
    setBusy(mode); setFatal(null); setPlaying(false);
    const c = spec ? { fn: spec.fn, check: spec.check, ...spec.tests[idx] } : undefined;
    try {
      const res = lang === "python" ? await runner.run(code, c) : await runJavaScript(code, c);
      if (c) res.steps = res.steps.filter((s) => !(s.stack.length === 1 && s.stack[0] === "main")); // hide module-level setup
      codeAtRun.current = code;
      setTrace(res); setI(0); setCaseIdx(idx); setRanCase(c ? idx : null);
      const dbg = mode === "debug" && res.steps.length > 0;
      setDebugging(dbg);
      setTab(dbg ? "variables" : "output");
    } catch (e) {
      setFatal((e as Error).message); setTrace(null); setRanCase(null); setDebugging(false); setTab("output");
    } finally { setBusy(null); }
  }, [code, lang, spec, caseIdx]);

  const runTests = useCallback(async () => {
    if (!spec) return;
    setBusy("tests"); setFatal(null); setDebugging(false); setPlaying(false);
    try {
      const res = lang === "python" ? await runner.runTests(code, spec) : await runJavaScriptTests(code, spec);
      setReport(res); setTab("tests");
      if (submitMode) await submitMode.onSubmit(res, builtinCount);
    } catch (e) { setFatal((e as Error).message); setReport(null); setTab("output"); }
    finally { setBusy(null); }
  }, [code, lang, spec, submitMode, builtinCount]);

  useEffect(() => {
    if (!playing) return;
    if (i >= stepsLen - 1) { setPlaying(false); return; }
    const id = setTimeout(() => setI((n) => n + 1), 700 / speed);
    return () => clearTimeout(id);
  }, [playing, i, stepsLen, speed]);

  useEffect(() => {
    if (!debugging) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") { e.preventDefault(); setI((n) => Math.min(stepsLen - 1, n + 1)); }
      if (e.key === "ArrowLeft") { e.preventDefault(); setI((n) => Math.max(0, n - 1)); }
      if (e.key === " " && (e.target as HTMLElement).tagName !== "BUTTON") { e.preventDefault(); setPlaying((p) => !p); }
      if (e.key === "Escape") { setDebugging(false); setPlaying(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [debugging, stepsLen]);

  const exitDebug = () => { setDebugging(false); setPlaying(false); };

  const marker = useMemo(() => {
    if (step) return { line: step.line, kind: "step" as const };
    const line = trace?.error?.line ?? report?.error?.line;
    if (line && codeAtRun.current === code) return { line, kind: "error" as const };
    return null;
  }, [step, trace, report, code]);

  const vars = step ? Object.entries(step.vars) : [];
  const outText = step && trace ? trace.out.slice(0, step.out) : trace?.out ?? "";
  const rtState = lang === "javascript" ? "ready" : rt;
  const runtimeLabel = lang === "javascript" ? "JavaScript ready" : rt === "ready" ? "Python 3.12 ready" : rt === "failed" ? "Runtime unavailable" : "Loading Python…";
  const graded = report ? report.results.map((r, n) => ({ r, n })).filter((x) => !noExp(x.n)) : [];
  const passed = graded.filter((x) => x.r.ok).length;
  const allPassed = !!report && !report.error && graded.length > 0 && passed === graded.length;
  const tleAt = report && !report.error ? report.results.findIndex((r) => r.tle) : -1;
  const limitMs = report?.limitMs ?? 0;
  const maxMs = report && !report.error ? Math.max(0, ...report.results.map((r) => r.ms ?? 0)) : 0;
  const slots = rawSpec ? argSlots(rawSpec, lang === "javascript") : [];
  const tabs: Tab[] = spec ? ["tests", "variables", "stack", "output"] : ["variables", "stack", "output"];
  const tabLabel: Record<Tab, string> = { tests: "Tests", variables: "Variables", stack: "Call stack", output: "Output" };

  return (
    <div className={"ws" + (dragging ? " dragging" : "")} ref={wsRef} style={{ ["--ph" as string]: panelH + "px" }}>
      <div className="ws-bar">
        <div className="lang" role="tablist" aria-label="Language">
          {(["python", "javascript"] as Lang[]).map((l) => (
            <button key={l} role="tab" aria-selected={lang === l} className={lang === l ? "on" : ""} onClick={() => onLang(l)} disabled={debugging}>{l === "python" ? "Python" : "JavaScript"}</button>
          ))}
        </div>
        <div className="ws-file">{fileName}{debugging && <span className="chip chip-accent">Debugging case {caseIdx + 1}</span>}</div>
        <span className={"rt rt-" + rtState}><i />{runtimeLabel}</span>
        <div className="grow" />
        <button className="btn btn-quiet" onClick={() => { onCodeChange(starter); exitDebug(); setTrace(null); setReport(null); }} title="Reset to starter code">
          <RotateCcw size={14} /> Reset
        </button>
        {!spec && (
          <button className="btn" disabled={!!busy || debugging} onClick={() => run("run")}>
            {busy === "run" ? <Loader2 size={14} className="spin" /> : <Play size={14} />} Run
          </button>
        )}
        {spec && (
          <>
            {!debugging && (
              <select className="case-select" value={caseIdx} onChange={(e) => setCaseIdx(+e.target.value)} aria-label="Test case for Run and Dry run" disabled={!!busy}>
                {spec.tests.map((tc, n) => (tc.perf && n < builtinCount ? null : <option key={n} value={n}>{n < builtinCount ? `Case ${n + 1}` : `Custom ${n - builtinCount + 1}`}</option>))}
              </select>
            )}
            <button className="btn" disabled={!!busy || debugging} onClick={() => run("run")} title="Run your function on the selected case and show its output">
              {busy === "run" ? <Loader2 size={14} className="spin" /> : <Play size={14} />} Run
            </button>
            <button className={"btn" + (submitMode ? " btn-primary" : "")} disabled={!!busy || debugging} onClick={runTests} title={submitMode ? "Runs all the tests and submits your result to your instructor" : undefined}>
              {busy === "tests" ? <Loader2 size={14} className="spin" /> : submitMode ? <Send size={14} /> : <ListChecks size={14} />} {submitMode ? "Submit" : "Run tests"}
            </button>
          </>
        )}
        <button className="btn btn-primary" disabled={!!busy && !debugging} onClick={() => (debugging ? exitDebug() : run("debug"))}>
          {busy === "debug" ? <Loader2 size={14} className="spin" /> : debugging ? <X size={14} /> : <Bug size={14} />}
          {debugging ? "Exit debugger" : "Dry run"}
        </button>
      </div>

      <div className="ws-editor">
        <CodeEditor lang={lang} value={code} onChange={onCodeChange} readOnly={debugging} marker={marker} noPaste={!!submitMode} onBlocked={flashBlocked} />
        {pasteNote && <div className="paste-note" role="status"><Ban size={14} />Pasting is turned off for assignments. Write your solution yourself.</div>}
      </div>

      {debugging && trace && (
        <div className="dbg-controls">
          <div className="transport">
            <button className="icon-btn" onClick={() => setI(0)} disabled={i === 0} aria-label="First step"><SkipBack size={15} /></button>
            <button className="icon-btn" onClick={() => setI((n) => n - 1)} disabled={i === 0} aria-label="Previous step"><StepBack size={15} /></button>
            <button className="icon-btn icon-btn-solid" onClick={() => { if (i >= stepsLen - 1) setI(0); setPlaying((p) => !p); }} aria-label={playing ? "Pause" : "Play"}>
              {playing ? <Pause size={15} /> : <Play size={15} />}
            </button>
            <button className="icon-btn" onClick={() => setI((n) => n + 1)} disabled={i >= stepsLen - 1} aria-label="Next step"><StepForward size={15} /></button>
          </div>
          <input className="scrub" type="range" min={0} max={stepsLen - 1} value={i} onChange={(e) => setI(+e.target.value)} aria-label="Execution timeline" />
          <div className="step-count tnum">{i + 1}<span> / {stepsLen}</span></div>
          <div className="speed" role="group" aria-label="Playback speed">
            {SPEEDS.map((s) => <button key={s} className={s === speed ? "on" : ""} onClick={() => setSpeed(s)}>{s}×</button>)}
          </div>
        </div>
      )}

      <div className="ws-resize" onPointerDown={startResize} onDoubleClick={() => setPanelH(minimized ? lastOpenH.current : 300)} role="separator" aria-orientation="horizontal" aria-label="Resize results panel (double-click to reset)">
        <i />
      </div>

      <div className="ws-panel">
        <div className="tabs" role="tablist">
          {tabs.map((tb) => (
            <button key={tb} role="tab" aria-selected={tab === tb} className={tab === tb ? "on" : ""} onClick={() => setTab(tb)}>
              {tabLabel[tb]}
              {tb === "output" && (trace?.error || fatal) && <i className="err-dot" />}
              {tb === "tests" && report && !report.error && <span className={"count " + (allPassed ? "ok" : "bad")}>{passed}/{graded.length}</span>}
            </button>
          ))}
          <div className="grow" />
          <button className="icon-btn panel-toggle" onClick={() => setPanelH(minimized ? lastOpenH.current : 42)} aria-label={minimized ? "Expand results panel" : "Minimise results panel"} title={minimized ? "Expand results panel" : "Minimise results panel"}>
            {minimized ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
          {step && <span className="hint">Line {step.line}{step.event === "return" ? " · return" : ""}   ← → to step · space to play</span>}
          {!debugging && trace && <span className="hint tnum">{stepsLen} steps recorded</span>}
        </div>

        <div className="ws-body">
          {tab === "tests" && spec && (
            <div className="tests">
              {report?.error && <pre className="console err">{report.error.msg}{report.error.line ? `  (line ${report.error.line})` : ""}</pre>}
              {report && !report.error && tleAt >= 0 && (
                <div className="tle-box" role="alert">
                  <Timer size={18} />
                  <div>
                    <b>Time Limit Exceeded</b>
                    <p>{spec.tests[tleAt]?.perf ? `On a large test (test ${tleAt + 1})` : `On test ${tleAt + 1}`} your code ran longer than {(limitMs / 1000).toLocaleString()} second{limitMs === 1000 ? "" : "s"}. It may be correct but too slow for big inputs. Look for repeated work: a loop inside a loop, something recomputed on every step, or recursion that revisits the same case. The tests after this one were not run.</p>
                  </div>
                </div>
              )}
              {report && !report.error && (
                <div className={"tests-sum " + (allPassed ? "ok" : "bad")}>
                  {allPassed ? <Check size={15} /> : <CircleX size={15} />}
                  <b>{allPassed ? "All tests passed" : tleAt >= 0 ? `${passed} of ${graded.length} passed` : `${passed} of ${graded.length} passed`}</b>
                  {maxMs > 0 && <span className="muted small tnum">slowest test {maxMs} ms</span>}
                  <div className="case-pills" aria-hidden>{report.results.map((r, n) => <i key={n} className={noExp(n) ? "info" : r.tle ? "tle" : r.skipped ? "skip" : r.ok ? "ok" : "bad"} style={{ animationDelay: `${n * 50}ms` }} />)}</div>
                  <div className="grow" />
                  {!submitMode && allPassed && problemId && statusOf(problemId) !== "solved" && <button className="btn sm btn-primary" onClick={() => setStatus(problemId, "solved")}>Mark as solved</button>}
                  {!submitMode && allPassed && problemId && statusOf(problemId) === "solved" && <span className="muted">Marked solved</span>}
                </div>
              )}
              {!report && <p className="muted small">{spec.tests.length} test cases. Press <b>{submitMode ? "Submit" : "Run tests"}</b> to {submitMode ? "check and submit your solution" : "check your solution"}, or <b>Dry run</b> one case to watch it line by line.</p>}
              <ol>
                {spec.tests.map((tc, n) => {
                  const r = report && !report.error ? report.results[n] : undefined;
                  const isCustom = n >= builtinCount, info = noExp(n), perf = !!tc.perf && !isCustom;
                  const bigNo = perf ? spec.tests.slice(0, n + 1).filter((x) => x.perf).length : 0;
                  return (
                    <li key={n} className={r ? (info ? "info" : r.tle ? "tle" : r.skipped ? "skip" : r.ok ? "pass" : "fail") : ""}>
                      <div className="case-head">
                        {r ? (info ? <Check size={14} className="si si-todo" /> : r.tle ? <Timer size={14} className="si si-revisit" /> : r.skipped ? <Minus size={14} className="si si-todo" /> : r.ok ? <Check size={14} className="si si-solved" /> : <CircleX size={14} className="si si-revisit" />) : null}
                        <b>{isCustom ? `Custom ${n - builtinCount + 1}` : perf ? `Large test ${bigNo}` : `Case ${n + 1}`}</b>
                        {isCustom && <span className="chip">custom</span>}
                        {perf && <span className="chip">speed</span>}
                        {r && !r.skipped && r.ms !== undefined && (perf || r.tle) && <span className={"ms tnum" + (r.tle ? " bad" : "")}>{r.tle ? `over ${(limitMs / 1000).toLocaleString()} s` : `${r.ms} ms`}</span>}
                        {r?.skipped && <span className="muted small">not run</span>}
                        <div className="grow" />
                        {!perf && <button className="btn btn-quiet sm" disabled={!!busy} onClick={() => run("debug", n)}><Bug size={12} />Dry run</button>}
                        {isCustom && <button className="icon-btn" aria-label="Delete custom case" onClick={() => removeCustom(problemId!, n - builtinCount)}><Trash2 size={13} /></button>}
                      </div>
                      <dl>
                        {tc.args.map((a, i) => <Fragment key={i}><dt>{slots[i]?.names.join(", ") ?? "input"}</dt><dd><Value v={a} compact /></dd></Fragment>)}
                        {!info && !perf && <><dt>Expected</dt><dd><Value v={tc.expected} compact /></dd></>}
                        {perf && r && !r.ok && !r.tle && !r.skipped && !r.error && <><dt>Result</dt><dd className="err">Wrong answer on this large input. The answer is not shown, so test smaller cases of the same kind to find the bug.</dd></>}
                        {r && !perf && !r.skipped && (info || !r.ok) && <><dt>{info ? "Output" : "Got"}</dt><dd className={r.error ? "err" : ""}>{r.error ?? <Value v={r.actual} other={info ? undefined : tc.expected} compact />}</dd></>}
                        {r && perf && r.error && <><dt>Error</dt><dd className="err">{r.error}</dd></>}
                        {r?.note && <><dt>Hint</dt><dd className="err">{r.note}</dd></>}
                      </dl>
                    </li>
                  );
                })}
              </ol>
              {report && !report.error && report.out && <><div className="tests-label">Your console output</div><pre className="console">{report.out}</pre></>}
              {rawSpec && problemId && (adding ? (
                <CaseForm slots={slots} expectedKind={kindOf(rawSpec.tests[0].expected)} onCancel={() => setAdding(false)}
                  onAdd={(c) => { addCustom(problemId, c); setAdding(false); }} />
              ) : (
                <button className="btn sm add-case" onClick={() => setAdding(true)}><Plus size={13} />Add your own test case</button>
              ))}
            </div>
          )}

          {tab === "variables" && (
            !debugging ? <Empty>Press <b>Dry run</b> to step through your code line by line.</Empty> :
            vars.length === 0 ? <Empty>No local variables in scope yet.</Empty> :
            <table className="vars">
              <thead><tr><th>Name</th><th>Value</th></tr></thead>
              <tbody>
                {vars.map(([k, v]) => {
                  const was = prev?.vars[k];
                  const changed = prev && was !== v;
                  return (
                    <tr key={k} className={changed ? "chg" : ""}>
                      <td className="mono">{k}</td>
                      <td className="mono">
                        {changed && was !== undefined && <span className="old">{was}</span>}
                        <span>{v}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {tab === "stack" && (
            !step ? <Empty>The call stack appears while debugging.</Empty> :
            <ol className="stack">
              {[...step.stack].reverse().map((f, n) => (
                <li key={n} className={n === 0 ? "top" : ""}><span className="mono">{f === "main" ? "<module>" : f + "()"}</span>{n === 0 && step.ret != null && <span className="ret mono">returns {step.ret}</span>}</li>
              ))}
            </ol>
          )}

          {tab === "output" && (
            fatal ? <pre className="console err">{fatal}</pre> :
            !trace ? <Empty>Press <b>Run</b> to see your function's output here.</Empty> :
            spec && ranCase !== null && (!debugging || i >= stepsLen - 1) && (trace.error || trace.caseResult) ? (
              <div className="rc-wrap">
                <ResultCard
                  key={`${ranCase}-${trace.out.length}-${trace.caseResult?.ok}-${trace.error?.msg ?? ""}`}
                  label={ranCase < builtinCount ? `Case ${ranCase + 1}` : `Custom ${ranCase - builtinCount + 1}`}
                  args={spec.tests[ranCase]?.args ?? []} slots={slots} expected={spec.tests[ranCase]?.expected}
                  result={trace.caseResult ?? undefined} noExpected={noExp(ranCase)} error={trace.error} out={trace.out}
                />
              </div>
            ) : (
              <pre className={"console" + ((!debugging && trace.error) ? " err-wrap" : "")}>
                {outText || (!trace.error ? <span className="faint">(no output yet)</span> : null)}
                {!debugging && trace.error && <span className="err">{(outText && !outText.endsWith("\n") ? "\n" : "") + trace.error.msg + (trace.error.line ? `  (line ${trace.error.line})` : "")}</span>}
              </pre>
            )
          )}
        </div>
      </div>
    </div>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <div className="empty">{children}</div>;

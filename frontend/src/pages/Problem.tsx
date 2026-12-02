import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { getProblem, getTopic } from "../data/curriculum";
import { useProgress } from "../store";
import { Diff, StatusMenu, StatusIcon } from "../components/ui";
import Workspace from "../components/Workspace";
import { starterFor } from "../data/jsTemplates";
import { helpersFor } from "../data/helpers";
import Statement from "../components/Statement";
import Hints from "../components/Hints";
import AssignmentStatus, { type Msg } from "../components/AssignmentStatus";
import { useAuth } from "../auth";
import type { AssignmentBase, Submission } from "../lib/api";
import { LIMIT_MS, type TestReport } from "../lib/spec";
import AssignmentNav from "../components/AssignmentNav";
import { camel, type SpecJson } from "../lib/spec";

const STEPS = [0, 320, 400, 560, 720];
const KEY = "ladder-left-w";

function useSplit() {
  const [w, setW] = useState<number>(() => { try { const v = Number(localStorage.getItem(KEY)); return Number.isFinite(v) && v >= 0 ? v : 400; } catch { return 400; } });
  const [drag, setDrag] = useState(false);
  const lastOpen = useRef(400);
  useEffect(() => { try { localStorage.setItem(KEY, String(Math.round(w))); } catch { /* ignore */ } if (w > 0) lastOpen.current = w; }, [w]);
  const clamp = (x: number) => Math.max(0, Math.min(x, Math.round(window.innerWidth * 0.7)));
  const start = (e: React.PointerEvent) => {
    e.preventDefault();
    const x0 = e.clientX, w0 = w;
    setDrag(true);
    const move = (ev: PointerEvent) => { const nw = clamp(w0 + ev.clientX - x0); setW(nw < 120 ? 0 : Math.max(280, nw)); };
    const up = () => { setDrag(false); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  const grow = () => setW((cur) => STEPS.find((s) => s > cur + 4) ?? STEPS[STEPS.length - 1]);
  const shrink = () => setW((cur) => [...STEPS].reverse().find((s) => s < cur - 4) ?? 0);
  return { w, drag, start, grow, shrink, reset: () => setW(w === 0 ? lastOpen.current : 400), atMin: w <= 0, atMax: w >= STEPS[STEPS.length - 1] };
}

export interface AsgCtx { assignment: AssignmentBase; submissions: Submission[] }
/** What the assignment page passes down so a problem can be submitted from inside it. */
export interface AsgMode {
  ctx: AsgCtx; msg: Msg | null; busy: boolean; nextHref: string | null;
  submit: (p: { problemId: string; code: string; lang: "python" | "javascript"; passed?: number; total?: number; error?: string }) => Promise<void>;
}

/** The practice site's problem page (admins). Students solve problems inside their assignment page instead. */
export default function ProblemPage() {
  const { user } = useAuth();
  const id = useParams()["*"];
  const aid = useSearchParams()[0].get("a");
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "student") return <Navigate to={aid ? (id ? `/assignments/${aid}/solve?p=${encodeURIComponent(id)}` : `/assignments/${aid}`) : "/assignments"} replace />;
  return <ProblemView id={id} />;
}

export function ProblemView({ id, asg }: { id?: string; asg?: AsgMode }) {
  const student = !!asg;
  const split = useSplit();
  const p = getProblem(id);
  const { data, setNote, setCode, statusOf, setLang } = useProgress();
  const lang = data.lang;
  const spec = useMemo<SpecJson | undefined>(
    () => (p?.spec ? { fn: lang === "python" ? p.spec.fn : camel(p.spec.fn), check: p.spec.check, tests: p.spec.tests, limitMs: LIMIT_MS[lang] } : undefined),
    [p, lang],
  );
  if (!p) return <Navigate to="/" replace />;
  const topic = getTopic(p.topic)!;
  const prev = topic.problems[p.step - 2], next = topic.problems[p.step];
  const starter = starterFor(p, lang);
  const codeKey = `${p.id}:${lang}`;
  const code = data.code[codeKey] ?? (lang === "python" ? data.code[p.id] : undefined) ?? starter;
  // in an assignment, "Run tests" becomes "Submit": run every built-in test, then send the code and the result in
  const submitMode = asg && spec ? {
    onSubmit: async (rep: TestReport, builtin: number) => {
      const passed = rep.error ? 0 : rep.results.slice(0, builtin).filter((r) => r.ok).length;
      const tle = rep.error ? -1 : rep.results.slice(0, builtin).findIndex((r) => r.tle);
      await asg.submit({ problemId: p.id, code, lang, passed, total: builtin, error: rep.error?.msg ?? (tle >= 0 ? `Time Limit Exceeded on test ${tle + 1} of ${builtin}` : undefined) });
    },
  } : undefined;
  return (
    <div className={"problem" + (split.drag ? " dragging" : "") + (split.w === 0 ? " left-closed" : "")} style={{ ["--left" as string]: split.w + "px" }}>
      <section className="problem-info" aria-hidden={split.w === 0}>
        {student
          ? <nav className="crumbs"><Link to="/assignments">Assignments</Link><span>/</span><Link to={`/assignments/${asg!.ctx.assignment.id}`}>{asg!.ctx.assignment.title}</Link></nav>
          : <nav className="crumbs"><Link to="/">Overview</Link><span>/</span><Link to={`/topic/${topic.id}`}>{topic.title}</Link></nav>}
        {!student && <div className="eyebrow">{p.section ? `${p.section} · ` : ""}Rung {p.step} of {topic.problems.length}</div>}
        <h1 className="h-md">{p.title}</h1>
        <div className="meta-row"><Diff d={p.diff} />{!student && <StatusMenu id={p.id} />}</div>

        {asg && (
          <AssignmentStatus
            title={asg.ctx.assignment.title} dueAt={asg.ctx.assignment.dueAt} startAt={asg.ctx.assignment.startAt}
            sub={asg.ctx.submissions.find((x) => x.problemId === p.id)} hasTests={!!spec} busy={asg.busy}
            msg={asg.msg && asg.msg.problemId === p.id ? asg.msg : null}
            nextHref={asg.nextHref} overviewHref={`/assignments/${asg.ctx.assignment.id}`}
            onManualSubmit={() => void asg.submit({ problemId: p.id, code, lang })}
          />
        )}

        {student ? null : p.url ? (
          <>
            <a className="btn btn-primary block" href={p.url} target="_blank" rel="noopener noreferrer">Open on LeetCode{p.premium ? " (Premium)" : ""}<ArrowUpRight size={14} /></a>
            <p className="hint-sm">Practise it here with the tests, or solve it on LeetCode and set the status above.</p>
          </>
        ) : (
          <>
            {p.relatedUrl && <a className="btn block" href={p.relatedUrl} target="_blank" rel="noopener noreferrer">Related on LeetCode<ArrowUpRight size={14} /></a>}
            <p className="hint-sm">{p.relatedUrl ? "Not an exact LeetCode problem. The link is a closely related one. " : "This one isn't on LeetCode. "}Test it right here with <b>Run tests</b>.</p>
          </>
        )}

        <Statement p={p} lang={lang} />

        <Hints id={p.id} />

        {p.spec && helpersFor(topic.id, lang, p.slug).length > 0 && (
          <details className="helpers">
            <summary>Inbuilt helpers</summary>
            <p className="hint-sm">Available in every program, no import needed.</p>
            <ul>{helpersFor(topic.id, lang, p.slug).map((h) => <li key={h.sig}><code>{h.sig}</code><span>{h.doc}</span></li>)}</ul>
          </details>
        )}

        {!student && <>
        <h3 className="label">Why this problem</h3>
        <p className="body">{prev && p.section === prev.section ? <><b>After {prev.title}.</b> </> : null}{p.why}</p>

        <h3 className="label">Ladder</h3>
        <ol className="mini-ladder">
          {topic.problems.map((q) => (
            <Fragment key={q.id}>
              {q.section && q.section !== topic.problems[q.step - 2]?.section && <li className="mini-sec">{q.section}</li>}
              <li className={q.id === p.id ? "cur" : ""}>
                <StatusIcon s={statusOf(q.id)} size={14} />
                <Link to={`/problem/${q.id}`}>{q.title}</Link>
              </li>
            </Fragment>
          ))}
        </ol>

        </>}

        <h3 className="label">Notes</h3>
        <textarea className="notes" value={data.notes[p.id] ?? ""} onChange={(e) => setNote(p.id, e.target.value)} placeholder="Pattern used, edge cases, complexity, mistakes…" />

        {asg && <AssignmentNav assignment={asg.ctx.assignment} submissions={asg.ctx.submissions} currentId={p.id} />}

        {!student && (
        <div className="pager">
          {prev ? <Link to={`/problem/${prev.id}`}><ArrowLeft size={14} />{prev.title}</Link> : <span />}
          {next ? <Link to={`/problem/${next.id}`}>{next.title}<ArrowRight size={14} /></Link> : <span />}
        </div>
        )}
      </section>

      <div className="splitter" onPointerDown={split.start} onDoubleClick={split.reset} role="separator" aria-orientation="vertical" aria-label="Resize problem panel (double-click to reset)">
        <div className="split-btns" onPointerDown={(e) => e.stopPropagation()}>
          <button onClick={split.shrink} disabled={split.atMin} aria-label="Shrink problem panel" title="Shrink problem panel"><ChevronLeft size={13} /></button>
          <button onClick={split.grow} disabled={split.atMax} aria-label="Widen problem panel" title="Widen problem panel"><ChevronRight size={13} /></button>
        </div>
      </div>

      <section className="problem-ws">
        <Workspace code={code} onCodeChange={(v) => setCode(codeKey, v)} starter={starter} lang={lang} onLang={setLang} spec={spec} rawSpec={p.spec} problemId={p.id} submitMode={submitMode} />
      </section>
    </div>
  );
}

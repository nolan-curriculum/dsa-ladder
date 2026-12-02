import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Download, FlaskConical, Loader2, Pencil, Trash2, X } from "lucide-react";
import { del, get, patch, type AssignmentSummary, type AuthUser, type Submission } from "../../lib/api";
import { getProblem } from "../../data/curriculum";
import CodeEditor from "../../components/CodeEditor";
import { Diff } from "../../components/ui";
import { DueChip, LoadState, SubChip, SubIcon, useLoad } from "../../components/portal";
import { downloadCsv, fmtDateTime, problemMeta, subState, SUB_LABEL } from "../../lib/format";
import { runner, runJavaScriptTests } from "../../lib/runner";
import { camel, LIMIT_MS, type TestReport } from "../../lib/spec";

interface Resp { assignment: AssignmentSummary; students: AuthUser[]; submissions: Submission[] }

export default function AssignmentReview() {
  const { id } = useParams();
  const nav = useNavigate();
  const { data, error, loading, reload, setData } = useLoad(() => get<Resp>(`/api/admin/assignments/${id}`), [id]);
  const [open, setOpen] = useState<{ student: string; problem: string } | null>(null);
  const [filter, setFilter] = useState<"all" | "review">("all");

  const a = data?.assignment;
  const find = (st: string, pr: string) => data?.submissions.find((s) => s.studentId === st && s.problemId === pr);
  const rows = useMemo(() => (data?.students ?? []).map((st) => {
    const mine = data!.submissions.filter((s) => s.studentId === st.id);
    const graded = mine.filter((s) => s.total !== null);
    const pct = graded.length ? Math.round((graded.reduce((n, s) => n + (s.passed! / Math.max(1, s.total!)), 0) / graded.length) * 100) : null;
    const marks = mine.filter((s) => s.grade !== null);
    return { st, done: mine.length, pct, toReview: mine.filter((s) => s.reviewedAt === null).length, avgGrade: marks.length ? Math.round(marks.reduce((n, s) => n + s.grade!, 0) / marks.length) : null };
  }).filter((r) => filter === "all" || r.toReview > 0), [data, filter]);

  const exportCsv = () => {
    if (!data || !a) return;
    downloadCsv(`${a.title.replace(/\W+/g, "-").toLowerCase()}-submissions.csv`, [
      ["Student", "Email", ...a.problemIds.map((p) => problemMeta(p).title), "Submitted", "Avg grade"],
      ...data.students.map((st) => {
        const r = rows.find((x) => x.st.id === st.id) ?? { done: 0, avgGrade: null };
        return [st.name, st.email, ...a.problemIds.map((p) => { const s = find(st.id, p); return s ? (s.total !== null ? `${s.passed}/${s.total}${s.late ? " (late)" : ""}` : `submitted${s.late ? " (late)" : ""}`) : "—"; }), `${data.submissions.filter((s) => s.studentId === st.id).length}/${a.problemIds.length}`, r.avgGrade ?? ""];
      }),
    ]);
  };
  const remove = async () => { if (!confirm("Delete this assignment and every submission for it? This cannot be undone.")) return; try { await del(`/api/admin/assignments/${id}`); nav("/admin/assignments"); } catch (e) { alert((e as Error).message); } };
  const patchSub = (s: Submission) => setData((d) => d && { ...d, submissions: d.submissions.map((x) => (x.id === s.id ? s : x)) });

  const totalToReview = data?.submissions.filter((s) => s.reviewedAt === null).length ?? 0;
  const sub = open ? find(open.student, open.problem) : undefined;
  return (
    <div className="page page-wide">
      <Link to="/admin/assignments" className="back"><ArrowLeft size={14} />Assignments</Link>
      <LoadState loading={loading} error={error} data={data} reload={reload} />
      {data && a && (
        <>
          <header className="page-head">
            <div>
              <div className="eyebrow">{a.batchName}</div>
              <div className="row gap"><h1 className="h-lg">{a.title}</h1><DueChip dueAt={a.dueAt} startAt={a.startAt} /></div>
              {a.instructions && <p className="instructions">{a.instructions}</p>}
            </div>
            <div className="row gap">
              <button className="btn sm" onClick={exportCsv}><Download size={14} />CSV</button>
              <Link className="btn sm" to={`/admin/assignments/${a.id}/edit`}><Pencil size={14} />Edit</Link>
              <button className="btn sm btn-quiet" onClick={() => void remove()}><Trash2 size={14} />Delete</button>
            </div>
          </header>

          <div className="metrics">
            <div className="metric"><div className="m-val tnum">{a.studentCount}</div><div className="m-key">Students</div></div>
            <div className="metric"><div className="m-val tnum">{a.completed}<small>/{a.studentCount}</small></div><div className="m-key">Submitted everything</div></div>
            <div className="metric"><div className="m-val tnum">{a.submissionCount}<small>/{a.studentCount * a.problemIds.length}</small></div><div className="m-key">Submissions</div></div>
            <div className="metric"><div className={"m-val tnum" + (totalToReview ? " hot" : "")}>{totalToReview}</div><div className="m-key">Not reviewed yet</div></div>
          </div>

          <section className="panel flush">
            <div className="panel-head pad"><h2>Submissions</h2>
              <div className="toggle-group" role="group" aria-label="Filter">
                <button className={filter === "all" ? "on" : ""} onClick={() => setFilter("all")}>Everyone</button>
                <button className={filter === "review" ? "on" : ""} onClick={() => setFilter("review")}>Needs review</button>
              </div>
            </div>
            {data.students.length === 0 ? <p className="muted pad">This batch has no students yet.</p> : (
              <div className="matrix-wrap">
                <table className="matrix">
                  <thead><tr>
                    <th className="m-stu">Student</th>
                    {a.problemIds.map((p, n) => { const m = problemMeta(p); return <th key={p} title={m.title}><span className="tnum">{n + 1}</span><small>{m.title}</small></th>; })}
                    <th>Done</th><th>Tests</th><th>Grade</th>
                  </tr></thead>
                  <tbody>
                    {rows.map(({ st, done, pct, avgGrade, toReview }) => (
                      <tr key={st.id}>
                        <th className="m-stu" scope="row"><b>{st.name}</b><small className="faint">{st.email}</small></th>
                        {a.problemIds.map((p) => {
                          const s = find(st.id, p), state = subState(s);
                          return (
                            <td key={p}>
                              <button className={"cellbtn st-" + state + (s && s.reviewedAt === null ? " unrev" : "")} onClick={() => setOpen({ student: st.id, problem: p })} disabled={!s} aria-label={`${st.name}, ${problemMeta(p).title}: ${SUB_LABEL[state]}`}>
                                <SubIcon state={state} size={15} />
                                <span className="tnum">{s ? (s.total !== null ? `${s.passed}/${s.total}` : s.grade !== null ? s.grade : "") : ""}</span>
                                {s?.late && <i className="late" title="Submitted late">L</i>}
                              </button>
                            </td>
                          );
                        })}
                        <td className="tnum">{done}/{a.problemIds.length}{toReview > 0 && <em className="pill-hot">{toReview}</em>}</td>
                        <td className="tnum">{pct === null ? <span className="faint">—</span> : pct + "%"}</td>
                        <td className="tnum">{avgGrade === null ? <span className="faint">—</span> : avgGrade}</td>
                      </tr>
                    ))}
                    {rows.length === 0 && <tr><td colSpan={a.problemIds.length + 4} className="muted pad">Nothing left to review.</td></tr>}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
      {open && sub && data && <ReviewPanel key={sub.id} sub={sub} student={data.students.find((s) => s.id === open.student)} onClose={() => setOpen(null)} onSaved={patchSub} />}
    </div>
  );
}

function ReviewPanel({ sub, student, onClose, onSaved }: { sub: Submission; student?: AuthUser; onClose: () => void; onSaved: (s: Submission) => void }) {
  const p = getProblem(sub.problemId), m = problemMeta(sub.problemId), st = subState(sub);
  const [grade, setGrade] = useState(sub.grade === null ? "" : String(sub.grade)), [fb, setFb] = useState(sub.feedback);
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [saved, setSaved] = useState(false);
  const [rerun, setRerun] = useState<{ busy: boolean; rep?: TestReport; msg?: string } | null>(null);

  const save = async () => {
    setBusy(true); setErr(""); setSaved(false);
    try { onSaved(await patch<Submission>(`/api/admin/submissions/${sub.id}`, { grade: grade === "" ? null : Number(grade), feedback: fb })); setSaved(true); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  // Admin re-checks the code in their own browser, so the recorded result doesn't have to be taken on trust.
  const verify = async () => {
    if (!p?.spec) return;
    setRerun({ busy: true });
    try {
      const spec = { fn: sub.lang === "python" ? p.spec.fn : camel(p.spec.fn), check: p.spec.check, tests: p.spec.tests, limitMs: LIMIT_MS[sub.lang] };
      const rep = sub.lang === "python" ? await runner.runTests(sub.code, spec) : await runJavaScriptTests(sub.code, spec);
      setRerun({ busy: false, rep });
    } catch (e) { setRerun({ busy: false, msg: (e as Error).message }); }
  };
  const rep = rerun?.rep, ok = rep && !rep.error ? rep.results.filter((r) => r.ok).length : 0;

  return (
    <div className="drawer-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Submission">
        <header className="dr-head">
          <div><div className="eyebrow">{student?.name} · {student?.email}</div><h2>{m.title}</h2></div>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </header>
        <div className="dr-body">
          <div className="dr-meta">
            <SubChip s={sub} state={st} />
            {m.diff && <Diff d={m.diff} />}
            <span className="muted small">{sub.lang === "python" ? "Python" : "JavaScript"} · attempt {sub.attempts} · {fmtDateTime(sub.submittedAt)}{sub.late ? " · late" : ""}</span>
          </div>
          {sub.error && <pre className="console err">{sub.error}</pre>}
          <div className="dr-code"><CodeEditor lang={sub.lang} value={sub.code} readOnly /></div>

          {p?.spec && (
            <div className="verify">
              <button className="btn sm" onClick={() => void verify()} disabled={rerun?.busy}>{rerun?.busy ? <Loader2 size={14} className="spin" /> : <FlaskConical size={14} />}Re-run tests here</button>
              {rerun?.msg && <span className="small bad-t">{rerun.msg}</span>}
              {rep && (rep.error ? <span className="small bad-t">Error: {rep.error.msg}</span> : <span className={"small " + (ok === rep.results.length ? "ok-t" : "bad-t")}>{ok} of {rep.results.length} passed in your browser{sub.passed !== null && (sub.passed === ok ? " · matches what the student submitted" : ` · student's run reported ${sub.passed}`)}</span>)}
            </div>
          )}

          <div className="review-form">
            <div className="rf-row">
              <label className="field narrow"><span>Grade <small className="faint">/ 100</small></span><input type="number" min={0} max={100} value={grade} onChange={(e) => { setGrade(e.target.value); setSaved(false); }} /></label>
              {sub.total !== null && <button type="button" className="btn sm btn-quiet" onClick={() => setGrade(String(Math.round(((sub.passed ?? 0) / Math.max(1, sub.total!)) * 100)))}>Use test score</button>}
            </div>
            <label className="field"><span>Feedback <small className="faint">visible to the student</small></span><textarea rows={4} value={fb} onChange={(e) => { setFb(e.target.value); setSaved(false); }} placeholder="What went well, what to improve…" /></label>
            {err && <div className="form-err" role="alert">{err}</div>}
            <div className="rf-actions">
              <button className="btn btn-primary" onClick={() => void save()} disabled={busy}>{busy && <Loader2 size={14} className="spin" />}Save review</button>
              {saved && <span className="small ok-t" role="status">Saved</span>}
              {sub.reviewedAt && !saved && <span className="faint small">Reviewed {fmtDateTime(sub.reviewedAt)}</span>}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, MessageSquare } from "lucide-react";
import { get, type AssignmentBase, type Submission } from "../../lib/api";
import { DueChip, LoadState, Progress, SubChip, useLoad } from "../../components/portal";
import { Diff } from "../../components/ui";
import { fmtDateTime, problemMeta, subState } from "../../lib/format";

export default function AssignmentPage() {
  const { id } = useParams();
  const { data, error, loading, reload } = useLoad(() => get<{ assignment: AssignmentBase; submissions: Submission[] }>(`/api/student/assignments/${id}`), [id]);
  const a = data?.assignment, subs = data?.submissions ?? [];
  const done = a ? a.problemIds.filter((p) => subs.some((s) => s.problemId === p)).length : 0;
  return (
    <div className="page">
      <Link to="/assignments" className="back"><ArrowLeft size={14} />All assignments</Link>
      <LoadState loading={loading} error={error} data={data} reload={reload} />
      {a && (
        <>
          <header className="page-head col">
            <div className="row gap"><h1 className="h-lg">{a.title}</h1><DueChip dueAt={a.dueAt} /></div>
            {a.instructions && <p className="instructions">{a.instructions}</p>}
            <p className="astart">Choose a problem below to open it. Each problem has its own statement, editor and Submit button.</p>
            <div className="prog-row"><Progress value={done} max={a.problemIds.length} /><span className="tnum muted">{done} of {a.problemIds.length} submitted</span></div>
          </header>
          <ol className="rows">
            {a.problemIds.map((pid, n) => {
              const m = problemMeta(pid), s = subs.find((x) => x.problemId === pid), st = subState(s);
              return (
                <li key={pid} className="row">
                  <span className="row-n tnum">{n + 1}</span>
                  <div className="row-main">
                    <div className="row-title">{m.exists ? <Link to={`/assignments/${a.id}/solve?p=${encodeURIComponent(pid)}`} className="row-link">{m.title}</Link> : `${m.title} (removed)`}{m.diff && <Diff d={m.diff} />}</div>
                    <div className="row-sub">{m.topic}{m.graded ? " · auto-checked with tests" : " · reviewed by your instructor"}</div>
                    {s && (
                      <div className="row-sub">
                        Submitted {fmtDateTime(s.submittedAt)} · attempt {s.attempts}{s.late ? " · late" : ""}
                        {s.grade !== null && <> · <b className="grade">{s.grade}/100</b></>}
                      </div>
                    )}
                    {s?.feedback && <div className="feedback"><MessageSquare size={13} /><span>{s.feedback}</span></div>}
                  </div>
                  <SubChip s={s} state={st} />
                  {m.exists && <Link className={"btn sm" + (st === "none" ? " btn-primary" : "")} to={`/assignments/${a.id}/solve?p=${encodeURIComponent(pid)}`}>{st === "none" ? "Solve" : "Open"}<ArrowRight size={13} /></Link>}
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}

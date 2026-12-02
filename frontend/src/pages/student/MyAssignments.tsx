import { Link } from "react-router-dom";
import { ArrowRight, ClipboardList, Lock } from "lucide-react";
import { get, type AssignmentBase, type Submission, type WindowState } from "../../lib/api";
import { useAuth } from "../../auth";
import { DueChip, Empty, LoadState, Progress, useLoad } from "../../components/portal";
import { subState } from "../../lib/format";

interface Resp { batch: string | null; assignments: (AssignmentBase & { state: WindowState; problemCount: number; submissions: Submission[] })[] }

export default function MyAssignments() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useLoad(() => get<Resp>("/api/student/assignments"));
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="eyebrow">{data?.batch ?? "Your batch"}</div>
          <h1 className="h-lg">Assignments</h1>
          <p className="lede">Hi {user?.name.split(" ")[0]}. Work set by your instructor appears here. Submit each problem from its page; the latest submission is what gets reviewed.</p>
        </div>
      </header>
      <LoadState loading={loading} error={error} data={data} reload={reload} />
      {data && data.assignments.length === 0 && <Empty icon={<ClipboardList size={20} />} title="No assignments yet">When your instructor publishes one for your batch, it shows up here.</Empty>}
      {data && data.assignments.length > 0 && (
        <ul className="cards">
          {data.assignments.map((a) => {
            if (a.state !== "open") return (
              <li key={a.id}>
                <div className="card-link locked" aria-disabled="true">
                  <div className="card-top"><h2><Lock size={14} />{a.title}</h2><DueChip dueAt={a.dueAt} startAt={a.startAt} /></div>
                  <div className="card-meta">{a.state === "scheduled" ? "Not open yet. The problems appear when it opens." : "This assignment is closed and can no longer be opened."}</div>
                </div>
              </li>
            );
            const done = a.problemIds.filter((p) => a.submissions.some((s) => s.problemId === p)).length;
            const passed = a.submissions.filter((s) => subState(s) === "passed").length;
            const graded = a.submissions.filter((s) => s.grade !== null).length;
            return (
              <li key={a.id}>
                <Link to={`/assignments/${a.id}`} className="card-link">
                  <div className="card-top">
                    <h2>{a.title}</h2>
                    <DueChip dueAt={a.dueAt} startAt={a.startAt} />
                  </div>
                  <div className="card-meta tnum">{a.problemCount} problems · {done} submitted · {passed} fully passing{graded ? ` · ${graded} graded` : ""}</div>
                  <Progress value={done} max={a.problemIds.length} />
                  <span className="card-go">{done === a.problemIds.length ? "Review" : done ? "Continue" : "Start"}<ArrowRight size={14} /></span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

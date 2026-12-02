import { Link } from "react-router-dom";
import { ArrowRight, Plus } from "lucide-react";
import { get, type AssignmentSummary, type Batch, type StudentRow } from "../../lib/api";
import { DueChip, LoadState, Progress, useLoad } from "../../components/portal";

export interface Overview { batches: Batch[]; students: StudentRow[]; assignments: AssignmentSummary[] }

export default function Dashboard() {
  const { data, error, loading, reload } = useLoad(() => get<Overview>("/api/admin/overview"));
  const toReview = data?.assignments.reduce((n, a) => n + a.toReview, 0) ?? 0;
  const subs = data?.assignments.reduce((n, a) => n + a.submissionCount, 0) ?? 0;
  return (
    <div className="page page-wide">
      <header className="page-head">
        <div><div className="eyebrow">Admin</div><h1 className="h-lg">Overview</h1></div>
        <Link to="/admin/assignments/new" className="btn btn-primary"><Plus size={14} />New assignment</Link>
      </header>
      <LoadState loading={loading} error={error} data={data} reload={reload} />
      {data && (
        <>
          <div className="metrics">
            <Metric k="Batches" v={data.batches.length} to="/admin/people" />
            <Metric k="Students" v={data.students.length} to="/admin/people" />
            <Metric k="Submissions" v={subs} />
            <Metric k="Awaiting review" v={toReview} hot={toReview > 0} />
          </div>
          <section className="panel">
            <div className="panel-head"><h2>Assignments</h2><Link to="/admin/assignments" className="link-more">All<ArrowRight size={13} /></Link></div>
            {data.assignments.length === 0 && <p className="muted">No assignments yet. Create one for a batch to get started.</p>}
            <ul className="plain-list">
              {data.assignments.slice(0, 6).map((a) => (
                <li key={a.id}>
                  <Link to={`/admin/assignments/${a.id}`} className="list-row">
                    <div className="lr-main"><b>{a.title}</b><span className="muted">{a.batchName} · {a.problemIds.length} problems</span></div>
                    <div className="lr-prog"><Progress value={a.completed} max={a.studentCount} /><span className="tnum muted">{a.completed}/{a.studentCount} finished</span></div>
                    {a.toReview > 0 && <span className="pill-hot tnum">{a.toReview} to review</span>}
                    <DueChip dueAt={a.dueAt} startAt={a.startAt} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}

function Metric({ k, v, to, hot }: { k: string; v: number; to?: string; hot?: boolean }) {
  const inner = <><div className={"m-val tnum" + (hot ? " hot" : "")}>{v}</div><div className="m-key">{k}</div></>;
  return to ? <Link to={to} className="metric">{inner}</Link> : <div className="metric">{inner}</div>;
}

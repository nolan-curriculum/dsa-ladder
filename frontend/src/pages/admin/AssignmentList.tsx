import { Link } from "react-router-dom";
import { Plus, ClipboardList } from "lucide-react";
import { get, type AssignmentSummary } from "../../lib/api";
import { DueChip, Empty, LoadState, Progress, useLoad } from "../../components/portal";
import { fmtDate } from "../../lib/format";

export default function AssignmentList() {
  const { data, error, loading, reload } = useLoad(() => get<{ assignments: AssignmentSummary[] }>("/api/admin/overview"));
  return (
    <div className="page page-wide">
      <header className="page-head">
        <div><div className="eyebrow">Admin</div><h1 className="h-lg">Assignments</h1></div>
        <Link to="/admin/assignments/new" className="btn btn-primary"><Plus size={14} />New assignment</Link>
      </header>
      <LoadState loading={loading} error={error} data={data} reload={reload} />
      {data && data.assignments.length === 0 && <Empty icon={<ClipboardList size={20} />} title="No assignments yet">Pick a batch and a few problems to create the first one.</Empty>}
      {data && data.assignments.length > 0 && (
        <div className="table">
          <div className="t-row t-head"><span>Assignment</span><span>Batch</span><span>Problems</span><span>Finished</span><span>To review</span><span>Deadline</span></div>
          {data.assignments.map((a) => (
            <Link key={a.id} to={`/admin/assignments/${a.id}`} className="t-row t-link">
              <span><b>{a.title}</b><small className="faint">Created {fmtDate(a.createdAt)}</small></span>
              <span>{a.batchName}</span>
              <span className="tnum">{a.problemIds.length}</span>
              <span className="fin"><Progress value={a.completed} max={a.studentCount} /><i className="tnum">{a.completed}/{a.studentCount}</i></span>
              <span className="tnum">{a.toReview > 0 ? <em className="pill-hot">{a.toReview}</em> : <span className="faint">0</span>}</span>
              <span><DueChip dueAt={a.dueAt} startAt={a.startAt} /></span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

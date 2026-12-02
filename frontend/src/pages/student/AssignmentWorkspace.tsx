import { useEffect, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { get, post, type Submission } from "../../lib/api";
import { LoadState, useLoad } from "../../components/portal";
import { ProblemView, type AsgCtx } from "../Problem";
import type { Msg } from "../../components/AssignmentStatus";
import { getProblem } from "../../data/curriculum";
import { useProgress } from "../../store";

/** One problem of an assignment, opened from the assignment page: statement, editor and tests, with the other problems listed below the statement. */
export default function AssignmentWorkspace() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const { data, error, loading, reload, setData } = useLoad(() => get<AsgCtx>(`/api/student/assignments/${id}`), [id]);
  const { setStatus, statusOf } = useProgress();
  const [msg, setMsg] = useState<Msg | null>(null), [busy, setBusy] = useState(false);

  const ids = data?.assignment.problemIds ?? [];
  const wanted = sp.get("p");
  const current = wanted && ids.includes(wanted) ? wanted : null;     // the student picked this problem on the assignment page
  useEffect(() => setMsg(null), [current]);

  // no valid problem in the link: back to the assignment page, where the student picks one
  if (data && !current) return <Navigate to={`/assignments/${id}`} replace />;

  const at = current ? ids.indexOf(current) : -1;
  const nextId = at >= 0 && at < ids.length - 1 ? ids[at + 1] : null;
  const link = (pid: string) => `/assignments/${id}/solve?p=${encodeURIComponent(pid)}`;

  const submit: NonNullable<Parameters<typeof ProblemView>[0]["asg"]>["submit"] = async (payload) => {
    if (!data) return;
    setBusy(true); setMsg(null);
    try {
      const s = await post<Submission>("/api/student/submissions", { assignmentId: data.assignment.id, ...payload });
      setData((d) => d && { ...d, submissions: [...d.submissions.filter((x) => x.problemId !== s.problemId), s] });
      const tests = s.total !== null;
      if (tests && s.passed === s.total) setStatus(s.problemId, "solved");                     // all tests pass: solved
      else if (statusOf(s.problemId) === "todo") setStatus(s.problemId, "attempted");
      setMsg({ problemId: s.problemId, ok: !tests || s.passed === s.total, text: tests ? (s.passed === s.total ? "Submitted and marked solved. Well done!" : s.error?.startsWith("Time Limit Exceeded") ? "Submitted, but your solution is too slow on a large test (Time Limit Exceeded). Make it faster and press Submit again." : "Submitted. Fix the failing tests and press Submit again whenever you like.") : "Submitted for review." });
    } catch (e) { setMsg({ problemId: payload.problemId, ok: false, text: (e as Error).message }); }
    finally { setBusy(false); }
  };

  if (!data || !current || !getProblem(current)) {
    return (
      <div className="page">
        <Link to="/assignments" className="back"><ArrowLeft size={14} />All assignments</Link>
        <LoadState loading={loading} error={error} data={data && current && getProblem(current) ? data : null} reload={reload} />
      </div>
    );
  }
  return <ProblemView id={current} asg={{ ctx: data, msg, busy, nextHref: nextId ? link(nextId) : null, submit }} />;
}

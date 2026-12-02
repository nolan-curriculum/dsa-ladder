import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { AssignmentBase, Submission } from "../lib/api";
import { problemMeta, subState } from "../lib/format";
import { Diff } from "./ui";
import { SubIcon } from "./portal";

interface Props { assignment: AssignmentBase; submissions: Submission[]; currentId: string }

/** Lets a student move between the problems of the assignment they are working on, without going back to the assignment page. */
export default function AssignmentNav({ assignment, submissions, currentId }: Props) {
  const ids = assignment.problemIds;
  const at = ids.indexOf(currentId);
  const href = (pid: string) => `/assignments/${assignment.id}/solve?p=${encodeURIComponent(pid)}`;
  const done = ids.filter((pid) => submissions.some((s) => s.problemId === pid)).length;
  const prev = at > 0 ? ids[at - 1] : null, next = at >= 0 && at < ids.length - 1 ? ids[at + 1] : null;
  return (
    <nav className="anav" aria-label="Problems in this assignment">
      <div className="anav-head">
        <span className="anav-title">Problems in this assignment</span>
        <span className="tnum faint">{done} of {ids.length} submitted</span>
      </div>
      <ol className="anav-list">
        {ids.map((pid, n) => {
          const m = problemMeta(pid), st = subState(submissions.find((s) => s.problemId === pid));
          return (
            <li key={pid}>
              <Link to={href(pid)} className={"anav-row" + (pid === currentId ? " cur" : "")} aria-current={pid === currentId ? "page" : undefined}>
                <span className="anav-n tnum">{n + 1}</span>
                <span className="anav-name">{m.title}</span>
                {m.diff && <Diff d={m.diff} />}
                <SubIcon state={st} size={15} />
              </Link>
            </li>
          );
        })}
      </ol>
      <div className="anav-pager">
        {prev ? <Link to={href(prev)} className="btn sm"><ArrowLeft size={13} />Previous</Link> : <span />}
        {next ? <Link to={href(next)} className="btn sm btn-primary">Next problem<ArrowRight size={13} /></Link> : <span />}
      </div>
    </nav>
  );
}

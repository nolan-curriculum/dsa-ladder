import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Loader2, MessageSquare, Send, XCircle } from "lucide-react";
import type { Submission } from "../lib/api";
import { fmtDateTime, subState } from "../lib/format";
import { DueChip } from "./portal";

export interface Msg { problemId: string; ok: boolean; text: string }
interface Props {
  title: string; dueAt: number | null; startAt?: number | null;
  sub?: Submission; hasTests: boolean; busy: boolean; msg: Msg | null;
  /** where "Next problem" goes; null on the last problem, where it becomes a link to the assignment overview */
  nextHref: string | null; overviewHref: string;
  onManualSubmit: () => void;
}

/** The status box at the top of an assignment problem: solved or not, the next step, and any feedback from the instructor. */
export default function AssignmentStatus({ title, dueAt, startAt, sub, hasTests, busy, msg, nextHref, overviewHref, onManualSubmit }: Props) {
  const st = subState(sub);
  const solved = st === "passed" || st === "manual";
  return (
    <div className={"astat" + (solved ? " solved" : "")}>
      <div className="astat-top"><Link to={overviewHref} className="astat-title" title="Back to the assignment: all problems, grades and feedback">{title}</Link><DueChip dueAt={dueAt} startAt={startAt} /></div>

      {st === "passed" && <div className="astat-line ok"><CheckCircle2 size={16} /><b>Solved</b><span>All {sub!.total} tests passed.</span></div>}
      {st === "manual" && <div className="astat-line ok"><CheckCircle2 size={16} /><b>Submitted</b><span>Waiting for your instructor to review it.</span></div>}
      {st === "partial" && <div className="astat-line bad"><XCircle size={16} /><b>{sub!.passed} of {sub!.total} tests pass</b><span>Fix it and press Submit again.</span></div>}
      {st === "none" && <p className="astat-hint">{hasTests ? <>Write your solution yourself (pasting from outside the editor is turned off), then press <b>Submit</b> under the editor. It runs every test and sends your result in.</> : <>Write your solution, then send it in for your instructor to review.</>}</p>}

      {msg && <div className={"astat-msg " + (msg.ok ? "ok" : "bad")} role="status">{msg.text}</div>}

      {!hasTests && (
        <button className="btn btn-primary block" onClick={onManualSubmit} disabled={busy}>{busy ? <Loader2 size={14} className="spin" /> : <Send size={14} />}{sub ? "Submit again" : "Submit for review"}</button>
      )}

      {sub && <div className="astat-last">Last submitted {fmtDateTime(sub.submittedAt)} · attempt {sub.attempts}{sub.grade !== null && <> · <b>{sub.grade}/100</b></>}</div>}
      {sub?.feedback && <div className="feedback"><MessageSquare size={13} /><span>{sub.feedback}</span></div>}

      <div className="astat-next">
        {nextHref
          ? <Link to={nextHref} className={"btn block" + (solved ? " btn-primary" : "")}>{solved ? "Next problem" : "Skip to next problem"}<ArrowRight size={14} /></Link>
          : <Link to={overviewHref} className={"btn block" + (solved ? " btn-primary" : "")}>{solved ? "Finish: back to the assignment" : "Back to the assignment"}<ArrowRight size={14} /></Link>}
      </div>
    </div>
  );
}

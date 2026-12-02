import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { ALL_PROBLEMS, TOPICS } from "../data/curriculum";
import { useProgress } from "../store";
import { Diff, Segments } from "../components/ui";

const WEEKS = 18;

function Activity({ solvedAt }: { solvedAt: Record<string, number> }) {
  const day = (t: number) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  const per = new Map<number, number>();
  Object.values(solvedAt).forEach((t) => per.set(day(t), (per.get(day(t)) ?? 0) + 1));
  const today = day(Date.now());
  const dow = new Date(today).getDay();
  const start = today - ((WEEKS - 1) * 7 + dow) * 86400000;
  const cells = [];
  for (let w = 0; w < WEEKS; w++) for (let d = 0; d < 7; d++) {
    const t = start + (w * 7 + d) * 86400000;
    if (t > today) { cells.push(<i key={t} className="cell cell-future" />); continue; }
    const n = per.get(t) ?? 0;
    cells.push(<i key={t} className={"cell l" + Math.min(n, 4)} title={`${new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" })}: ${n} solved`} />);
  }
  const total = Object.keys(solvedAt).length;
  return (
    <section className="panel">
      <div className="panel-head"><h2>Activity</h2><span className="muted tnum">{total} solved all-time</span></div>
      <div className="heat" style={{ gridTemplateRows: "repeat(7, 1fr)" }}>{cells}</div>
    </section>
  );
}

export default function Home() {
  const { counts, nextUp, data, topicSolved } = useProgress();
  const total = ALL_PROBLEMS.length;
  const target = nextUp ? (nextUp.problem ? `/problem/${nextUp.problem.id}` : `/topic/${nextUp.topic.id}`) : "/";

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Overview</h1>
          <p className="lede">A structured path from fundamentals to interview-level problems. Read the pattern, climb the ladder, dry-run your code.</p>
        </div>
      </header>

      <div className="metrics">
        <div><span className="m-val tnum">{counts.solved}<small>/{total}</small></span><span className="m-key">Solved</span></div>
        <div><span className="m-val tnum">{counts.attempted}</span><span className="m-key">Attempted</span></div>
        <div><span className="m-val tnum">{counts.revisit}</span><span className="m-key">To revisit</span></div>
        <div><span className="m-val tnum">{Object.values(data.read).filter(Boolean).length}<small>/{TOPICS.length}</small></span><span className="m-key">Topics read</span></div>
      </div>

      <div className="grid-2">
        <section className="panel">
          <div className="panel-head"><h2>Up next</h2></div>
          {nextUp ? (
            <div className="upnext">
              <div className="eyebrow">{nextUp.problem ? "Continue the ladder" : "Start with the theory"} · {nextUp.topic.title}</div>
              <div className="upnext-title">
                {nextUp.problem ? nextUp.problem.title : `Read: ${nextUp.topic.title}`}
                {nextUp.problem && <Diff d={nextUp.problem.diff} />}
              </div>
              <p className="muted">{nextUp.problem ? nextUp.problem.why : nextUp.topic.blurb}</p>
              <Link to={target} className="btn btn-primary">{nextUp.problem ? "Open problem" : "Open topic"}<ArrowRight size={14} /></Link>
            </div>
          ) : <p className="muted">Every problem is solved. Revisit the ones you flagged.</p>}
        </section>
        <Activity solvedAt={data.solvedAt} />
      </div>

      <section className="panel flush">
        <div className="panel-head pad"><h2>Roadmap</h2><span className="muted">{TOPICS.length} topics · {total} problems</span></div>
        <div className="table">
          <div className="tr th"><span>#</span><span>Topic</span><span className="hide-sm">Progress</span><span className="right">Solved</span></div>
          {TOPICS.map((t, n) => (
            <Link key={t.id} to={`/topic/${t.id}`} className="tr row-link">
              <span className="muted tnum">{String(n + 1).padStart(2, "0")}</span>
              <span className="tcell"><b>{t.title}</b>{data.read[t.id] && <span className="chip"><Check size={11} />Read</span>}<small className="muted">{t.blurb}</small></span>
              <span className="hide-sm"><Segments topic={t} /></span>
              <span className="right tnum">{topicSolved(t)}<span className="muted"> / {t.problems.length}</span></span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

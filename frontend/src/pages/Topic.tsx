import { Fragment } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowUpRight, Check, Lock, Play } from "lucide-react";
import { TOPICS, getTopic } from "../data/curriculum";
import { useProgress } from "../store";
import { Diff, StatusMenu, StatusIcon, Segments } from "../components/ui";

export default function TopicPage() {
  const { topicId } = useParams();
  const topic = getTopic(topicId);
  const { data, toggleRead, statusOf, topicSolved } = useProgress();
  if (!topic) return <Navigate to="/" replace />;
  const idx = TOPICS.indexOf(topic);
  const read = !!data.read[topic.id];
  const next = TOPICS[idx + 1];

  return (
    <div className="page page-topic">
      <header className="page-head">
        <div>
          <div className="eyebrow">Topic {String(idx + 1).padStart(2, "0")} of {TOPICS.length}</div>
          <h1>{topic.title}</h1>
          <p className="lede">{topic.blurb}</p>
        </div>
      </header>

      <div className="topic-layout">
        <div className="topic-main">
          <section className="step">
            <div className="step-head"><span className={"step-n" + (read ? " done" : "")}>{read ? <Check size={14} /> : 1}</span><h2>Learn the pattern</h2></div>
            <article className="prose" dangerouslySetInnerHTML={{ __html: topic.theory }} />
            <div className="codeblock">
              <div className="codeblock-head"><span>Template</span><Link to={`/playground/${topic.id}`} className="btn btn-quiet sm"><Play size={12} />Dry-run this</Link></div>
              <pre>{topic.template}</pre>
            </div>
            <div className="read-bar">
              <span className="muted">{read ? "Problems are unlocked." : "Mark this as read to unlock the problem ladder."}</span>
              <button className={"btn " + (read ? "" : "btn-primary")} onClick={() => toggleRead(topic.id)}>
                {read ? <><Check size={14} />Read — undo</> : "I've read this"}
              </button>
            </div>
          </section>

          <section className={"step" + (read ? "" : " step-locked")}>
            <div className="step-head"><span className="step-n">2</span><h2>Problem ladder</h2>{!read && <span className="chip"><Lock size={11} />Locked</span>}</div>
            <p className="muted lede-sm">Each problem reuses an idea from the one before it. Solve in order.</p>
            <ol className="ladder">
              {topic.problems.map((p) => {
                const s = statusOf(p.id);
                const prevP = topic.problems[p.step - 2];
                const newSection = !!p.section && p.section !== prevP?.section;
                const inSec = p.section ? topic.problems.filter((q) => q.section === p.section) : [];
                return (
                  <Fragment key={p.id}>
                  {newSection && (
                    <li className="sec-head" aria-hidden>
                      <span>{p.section}</span>
                      <span className="tnum">{inSec.filter((q) => statusOf(q.id) === "solved").length}/{inSec.length}</span>
                    </li>
                  )}
                  <li className={"rung r-" + s}>
                    <span className="node">{s === "solved" ? <Check size={13} strokeWidth={3} /> : p.step}</span>
                    <div className="rung-body">
                      <div className="rung-top">
                        <Link to={read ? `/problem/${p.id}` : "#"} className="rung-title" tabIndex={read ? 0 : -1}>{p.title}</Link>
                        <Diff d={p.diff} />
                      </div>
                      <p className="rung-why"><span>{p.step === 1 ? "Foundation" : newSection ? p.section : `Builds on ${prevP.title}`}</span>{p.why}</p>
                    </div>
                    <div className="rung-actions">
                      {p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer" className="btn btn-quiet sm" tabIndex={read ? 0 : -1}>LeetCode{p.premium ? " · Premium" : ""}<ArrowUpRight size={13} /></a>
                        : p.relatedUrl ? <a href={p.relatedUrl} target="_blank" rel="noopener noreferrer" className="btn btn-quiet sm" tabIndex={read ? 0 : -1} title="Closely related, not identical">Related<ArrowUpRight size={13} /></a>
                        : <span className="chip" title="Not on LeetCode: test it on this platform">Platform only</span>}
                      <StatusMenu id={p.id} />
                    </div>
                  </li>
                  </Fragment>
                );
              })}
            </ol>
          </section>

          {next && <Link to={`/topic/${next.id}`} className="next-topic"><span className="muted">Next topic</span><b>{next.title}</b></Link>}
        </div>

        <aside className="topic-aside">
          <div className="panel">
            <div className="panel-head"><h2>Progress</h2><span className="tnum muted">{topicSolved(topic)}/{topic.problems.length}</span></div>
            <Segments topic={topic} className="segs-lg" />
            <ul className="mini-list">
              {topic.problems.map((p) => (
                <li key={p.id}><StatusIcon s={statusOf(p.id)} size={14} /><span>{p.title}</span></li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowUp, ChevronDown, ChevronRight, FlaskConical, Loader2, Search, X } from "lucide-react";
import { get, post, put, type AssignmentSummary, type Batch } from "../../lib/api";
import { TOPICS } from "../../data/curriculum";
import { Diff } from "../../components/ui";
import { LoadState, useLoad } from "../../components/portal";
import { fromLocalInput, problemMeta, toLocalInput } from "../../lib/format";
import type { Overview } from "./Dashboard";

export default function AssignmentForm() {
  const { id } = useParams();
  const editing = !!id;
  const nav = useNavigate();
  const ov = useLoad(() => get<Overview>("/api/admin/overview"));
  const existing = useLoad(() => (id ? get<{ assignment: AssignmentSummary }>(`/api/admin/assignments/${id}`) : Promise.resolve(null)), [id]);

  const [title, setTitle] = useState(""), [instr, setInstr] = useState(""), [batchId, setBatchId] = useState(""), [due, setDue] = useState(""), [start, setStart] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [q, setQ] = useState(""), [open, setOpen] = useState<Record<string, boolean>>({ "linked-list": true });
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);

  useEffect(() => {
    const a = existing.data?.assignment;
    if (a) { setTitle(a.title); setInstr(a.instructions); setBatchId(a.batchId); setDue(toLocalInput(a.dueAt)); setStart(toLocalInput(a.startAt ?? null)); setPicked(a.problemIds); }
  }, [existing.data]);
  useEffect(() => { if (!batchId && ov.data?.batches[0]) setBatchId(ov.data.batches[0].id); }, [ov.data, batchId]);

  const toggle = (pid: string) => setPicked((p) => (p.includes(pid) ? p.filter((x) => x !== pid) : [...p, pid]));
  // select (or clear) every problem in a topic; with a search active it applies to the matches only
  const setMany = (ids: string[], on: boolean) => setPicked((p) => (on ? [...p, ...ids.filter((x) => !p.includes(x))] : p.filter((x) => !ids.includes(x))));
  const move = (i: number, d: -1 | 1) => setPicked((p) => { const n = [...p], j = i + d; if (j < 0 || j >= n.length) return p; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const needle = q.trim().toLowerCase();
  const groups = useMemo(() => TOPICS.map((t) => ({ t, list: t.problems.filter((p) => !needle || p.title.toLowerCase().includes(needle) || (p.section ?? "").toLowerCase().includes(needle)) })).filter((g) => g.list.length), [needle]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      const sT = fromLocalInput(start), eT = fromLocalInput(due);
      if (sT !== null && eT !== null && eT <= sT) throw new Error("The closing time must be after the opening time");
      const body = { title, instructions: instr, batchId, startAt: fromLocalInput(start), dueAt: fromLocalInput(due), problemIds: picked };
      const a = editing ? await put<{ id: string }>(`/api/admin/assignments/${id}`, body) : await post<{ id: string }>("/api/admin/assignments", body);
      nav(`/admin/assignments/${a.id}`);
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };

  const batches: Batch[] = ov.data?.batches ?? [];
  return (
    <div className="page page-wide">
      <Link to={editing ? `/admin/assignments/${id}` : "/admin/assignments"} className="back"><ArrowLeft size={14} />{editing ? "Back to assignment" : "Assignments"}</Link>
      <header className="page-head"><div><div className="eyebrow">Admin</div><h1 className="h-lg">{editing ? "Edit assignment" : "New assignment"}</h1></div></header>
      <LoadState loading={ov.loading || (editing && existing.loading)} error={ov.error || existing.error} data={ov.data && (!editing || existing.data)} reload={() => { ov.reload(); existing.reload(); }} />
      {ov.data && (!editing || existing.data) && (
        batches.length === 0 ? (
          <div className="empty"><b>Create a batch first</b><p>Assignments are given to a batch.</p><Link className="btn btn-primary sm" to="/admin/people">Go to batches</Link></div>
        ) : (
          <form onSubmit={save} className="af">
            <section className="panel af-details">
              <label className="field"><span>Title</span><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Linked List · Week 1" required maxLength={120} /></label>
              <div className="two">
                <label className="field"><span>Batch</span>
                  <select value={batchId} onChange={(e) => setBatchId(e.target.value)} disabled={editing}>{batches.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.students})</option>)}</select>
                  {editing && <small className="faint">A batch can't be changed after creating the assignment.</small>}
                </label>
                <label className="field"><span>Opens <small className="faint">optional · blank = open now</small></span><input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} /></label>
              </div>
              <div className="two">
                <label className="field"><span>Closes <small className="faint">optional · students can't open it after this</small></span><input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} min={start || undefined} /></label>
                <div className="field"><span>Schedule</span><small className="faint sched-note">{start ? `Students can open it from ${new Date(start).toLocaleString()}` : "Students can open it immediately"}{due ? `, until ${new Date(due).toLocaleString()}.` : ", with no end."}</small></div>
              </div>
              <label className="field"><span>Instructions <small className="faint">shown to students</small></span><textarea rows={5} value={instr} onChange={(e) => setInstr(e.target.value)} placeholder="What to focus on, rules, how it will be graded…" maxLength={4000} /></label>
              {err && <div className="form-err" role="alert">{err}</div>}
              <div className="af-actions">
                <button className="btn btn-primary" disabled={busy || picked.length === 0 || !title.trim()}>{busy && <Loader2 size={14} className="spin" />}{editing ? "Save changes" : "Create assignment"}</button>
                <span className="muted small tnum">{picked.length} problem{picked.length === 1 ? "" : "s"} selected</span>
              </div>
            </section>

            <section className="panel af-pick">
              <div className="panel-head"><h2>Problems</h2><span className="muted small">Order matters: students see them top to bottom.</span></div>
              {picked.length > 0 && (
                <ol className="picked">
                  {picked.map((pid, i) => { const m = problemMeta(pid); return (
                    <li key={pid}>
                      <span className="row-n tnum">{i + 1}</span><span className="pk-title">{m.title}</span>{m.diff && <Diff d={m.diff} />}
                      <button type="button" className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><ArrowUp size={14} /></button>
                      <button type="button" className="icon-btn" onClick={() => move(i, 1)} disabled={i === picked.length - 1} aria-label="Move down"><ArrowDown size={14} /></button>
                      <button type="button" className="icon-btn" onClick={() => toggle(pid)} aria-label={`Remove ${m.title}`}><X size={14} /></button>
                    </li>); })}
                </ol>
              )}
              <label className="search"><Search size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search problems or sections" aria-label="Search problems" /></label>
              <div className="pick-groups">
                {groups.map(({ t, list }) => {
                  const isOpen = open[t.id] || !!needle, n = list.filter((p) => picked.includes(p.id)).length;
                  return (
                    <div key={t.id} className="pg">
                      <div className="pg-head">
                        <button type="button" className="pg-toggle" onClick={() => setOpen((o) => ({ ...o, [t.id]: !o[t.id] }))} aria-expanded={isOpen}>
                          {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}<b>{t.title}</b><span className="faint tnum">{n ? `${n} selected · ` : ""}{list.length}</span>
                        </button>
                        <button type="button" className="btn sm" onClick={() => setMany(list.map((p) => p.id), n < list.length)} aria-label={`${n === list.length ? "Clear" : "Select all"} in ${t.title}`}>
                          {n === list.length ? "Clear all" : needle ? "Select matches" : "Select all"}
                        </button>
                      </div>
                      {isOpen && (
                        <ul>
                          {list.map((p, k) => (
                            <li key={p.id}>
                              {p.section && p.section !== list[k - 1]?.section && <div className="pg-sec">{p.section}</div>}
                              <label className="pg-row">
                                <input type="checkbox" checked={picked.includes(p.id)} onChange={() => toggle(p.id)} />
                                <span className="pg-name">{p.title}</span>
                                {p.spec && <span className="tag" title="Has built-in tests, so submissions are graded automatically"><FlaskConical size={11} />tests</span>}
                                <Diff d={p.diff} />
                              </label>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
                {groups.length === 0 && <p className="muted small">No problems match “{q}”.</p>}
              </div>
              <p className="hint-sm">Problems tagged <b>tests</b> are checked automatically on submit. The others are LeetCode-style problems your students solve in the editor and you review by hand.</p>
            </section>
          </form>
        )
      )}
    </div>
  );
}

import { useMemo, useState } from "react";
import { Copy, Download, KeyRound, Loader2, Plus, Trash2, UserPlus, Users, X } from "lucide-react";
import { del, get, patch, post, type StudentRow } from "../../lib/api";
import { relative } from "../../lib/format";
import { Empty, LoadState, Modal, useLoad } from "../../components/portal";
import { downloadCsv } from "../../lib/format";
import type { Overview } from "./Dashboard";

interface ResetReq { userId: string; name: string; email: string; requestedAt: number; codeIssued: boolean; expiresAt: number | null }
interface Cred { name: string; email: string; password: string }

export default function People() {
  const { data, error, loading, reload } = useLoad(() => get<Overview>("/api/admin/overview"));
  const [sel, setSel] = useState<string | "all">("all");
  const [creds, setCreds] = useState<{ title: string; rows: Cred[]; skipped?: { email: string; reason: string }[] } | null>(null);
  const [dlg, setDlg] = useState<null | "one" | "many">(null);
  const [newBatch, setNewBatch] = useState(""), [msg, setMsg] = useState("");
  const rq = useLoad(() => get<{ requests: ResetReq[] }>("/api/admin/resets"));
  const [issued, setIssued] = useState<{ code: string; name: string; email: string; minutes: number } | null>(null);
  const issue = async (r: ResetReq) => { setMsg(""); try { setIssued(await post(`/api/admin/resets/${r.userId}/issue`)); rq.reload(); } catch (e) { setMsg((e as Error).message); } };
  const dismiss = async (r: ResetReq) => { try { await del(`/api/admin/resets/${r.userId}`); rq.reload(); } catch (e) { setMsg((e as Error).message); } };

  const batch = data?.batches.find((b) => b.id === sel);
  const students = useMemo(() => (data?.students ?? []).filter((s) => sel === "all" || s.batchId === sel), [data, sel]);
  const batchName = (id: string | null) => data?.batches.find((b) => b.id === id)?.name ?? "—";
  const run = async (fn: () => Promise<unknown>) => { setMsg(""); try { await fn(); reload(); } catch (e) { setMsg((e as Error).message); } };

  const addBatch = (e: React.FormEvent) => { e.preventDefault(); if (!newBatch.trim()) return; void run(async () => { const b = await post<{ id: string }>("/api/admin/batches", { name: newBatch }); setNewBatch(""); setSel(b.id); }); };
  const [reset, setReset] = useState<StudentRow | null>(null);
  const doReset = async (s: StudentRow, password: string) => { const r = await patch<{ password: string }>(`/api/admin/students/${s.id}`, { resetPassword: true, password: password || undefined }); setReset(null); reload(); setCreds({ title: "New password", rows: [{ name: s.name, email: s.email, password: r.password }] }); };
  const remove = (s: StudentRow) => { if (!confirm(`Delete ${s.name} and all of their submissions? This cannot be undone.`)) return; void run(() => del(`/api/admin/students/${s.id}`)); };
  const removeBatch = () => { if (batch && confirm(`Delete the batch "${batch.name}"?`)) void run(async () => { await del(`/api/admin/batches/${batch.id}`); setSel("all"); }); };

  return (
    <div className="page page-wide">
      <header className="page-head">
        <div><div className="eyebrow">Admin</div><h1 className="h-lg">Batches &amp; students</h1><p className="lede">Create a batch, add students with their login, then assign work to the batch.</p></div>
      </header>
      <LoadState loading={loading} error={error} data={data} reload={reload} />
      {msg && <div className="form-err" role="alert">{msg}</div>}
      {rq.data && rq.data.requests.length > 0 && (
        <section className="panel" style={{ marginBottom: 18 }}>
          <div className="panel-head"><h2>Password reset requests</h2><span className="pill-hot tnum">{rq.data.requests.length}</span></div>
          {rq.data.requests.map((r) => (
            <div key={r.userId} className="reset-req">
              <div><b>{r.name}</b><small>{r.email} · asked {relative(r.requestedAt)}{r.codeIssued && r.expiresAt ? ` · code valid until ${new Date(r.expiresAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : ""}</small></div>
              <button className="btn btn-primary sm" onClick={() => void issue(r)}><KeyRound size={13} />{r.codeIssued ? "New code" : "Generate code"}</button>
              <button className="icon-btn" onClick={() => void dismiss(r)} aria-label={`Dismiss request from ${r.name}`} title="Dismiss"><X size={15} /></button>
            </div>
          ))}
        </section>
      )}
      {data && (
        <div className="people">
          <aside className="batch-list">
            <button className={"batch-item" + (sel === "all" ? " on" : "")} onClick={() => setSel("all")}><span>All students</span><em className="tnum">{data.students.length}</em></button>
            {data.batches.map((b) => <button key={b.id} className={"batch-item" + (sel === b.id ? " on" : "")} onClick={() => setSel(b.id)}><span>{b.name}</span><em className="tnum">{b.students}</em></button>)}
            <form onSubmit={addBatch} className="batch-new">
              <input value={newBatch} onChange={(e) => setNewBatch(e.target.value)} placeholder="New batch name" aria-label="New batch name" maxLength={80} />
              <button className="btn sm" disabled={!newBatch.trim()}><Plus size={13} />Add</button>
            </form>
          </aside>

          <section className="people-main">
            <div className="pm-head">
              <h2>{batch ? batch.name : "All students"}</h2>
              <div className="grow" />
              {batch && batch.students === 0 && batch.assignments === 0 && <button className="btn btn-quiet sm" onClick={removeBatch}><Trash2 size={13} />Delete batch</button>}
              <button className="btn sm" onClick={() => setDlg("many")} disabled={data.batches.length === 0}><Users size={14} />Add many</button>
              <button className="btn btn-primary sm" onClick={() => setDlg("one")} disabled={data.batches.length === 0}><UserPlus size={14} />Add student</button>
            </div>
            {students.length === 0 ? (
              <Empty icon={<Users size={20} />} title="No students here yet">Add one student, or paste a whole class at once with “Add many”.</Empty>
            ) : (
              <div className="table">
                <div className="t-row t-head stu"><span>Student</span><span>Batch</span><span>Submissions</span><span /></div>
                {students.map((s) => (
                  <div key={s.id} className="t-row stu">
                    <span><b>{s.name}</b><small className="faint">{s.email}</small></span>
                    <span>
                      <select className="plain-select" value={s.batchId ?? ""} aria-label={`Batch for ${s.name}`} onChange={(e) => void run(() => patch(`/api/admin/students/${s.id}`, { batchId: e.target.value }))}>
                        {data.batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                      </select>
                    </span>
                    <span className="tnum">{s.submissions}</span>
                    <span className="acts">
                      <button className="icon-btn" onClick={() => setReset(s)} aria-label={`Reset password for ${s.name}`} title="Reset password"><KeyRound size={15} /></button>
                      <button className="icon-btn" onClick={() => remove(s)} aria-label={`Delete ${s.name}`} title="Delete student"><Trash2 size={15} /></button>
                    </span>
                  </div>
                ))}
              </div>
            )}
            <p className="hint-sm">Passwords are stored hashed, so they can't be shown again. Use the key icon to issue a new one. {sel === "all" ? "" : `Showing ${batchName(sel)}.`}</p>
          </section>
        </div>
      )}

      {dlg && data && <AddDialog mode={dlg} batches={data.batches} initial={batch?.id ?? data.batches[0]?.id} onClose={() => setDlg(null)} onDone={(c, sk) => { setDlg(null); reload(); setCreds({ title: "Student logins created", rows: c, skipped: sk }); }} />}
      {issued && (
        <Modal title="Reset code" onClose={() => setIssued(null)}>
          <p className="muted small">Give this code to <b>{issued.name}</b> ({issued.email}). It works once, for {issued.minutes} minutes. They enter it on the “Forgot password?” page.</p>
          <div className="bigcode">{issued.code}</div>
          <div className="modal-actions"><button className="btn" onClick={() => void navigator.clipboard?.writeText(issued.code)}><Copy size={14} />Copy</button><button className="btn btn-primary" onClick={() => setIssued(null)}>Done</button></div>
        </Modal>
      )}
      {reset && <ResetDialog s={reset} onClose={() => setReset(null)} onReset={doReset} />}
      {creds && <CredsDialog {...creds} onClose={() => setCreds(null)} />}
    </div>
  );
}

function AddDialog({ mode, batches, initial, onClose, onDone }: { mode: "one" | "many"; batches: { id: string; name: string }[]; initial?: string; onClose: () => void; onDone: (c: Cred[], skipped: { email: string; reason: string }[]) => void }) {
  const [batchId, setBatchId] = useState(initial ?? ""), [name, setName] = useState(""), [email, setEmail] = useState(""), [password, setPassword] = useState("");
  const [bulk, setBulk] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      const students = mode === "one" ? [{ name, email, password: password || undefined }] : bulk.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
        const parts = l.split(/[,\t]/).map((x) => x.trim()); // "Name, email[, password]"
        return { name: parts[0], email: parts[1] ?? "", password: parts[2] || undefined };
      });
      const r = await post<{ created: Cred[]; skipped: { email: string; reason: string }[] }>("/api/admin/students", { batchId, students });
      if (r.created.length === 0) { setErr(r.skipped.map((s) => `${s.email}: ${s.reason}`).join("\n") || "Nothing was added"); return; }
      onDone(r.created, r.skipped);
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  return (
    <Modal title={mode === "one" ? "Add a student" : "Add many students"} onClose={onClose} wide={mode === "many"}>
      <form onSubmit={submit} className="stack">
        <label className="field"><span>Batch</span><select value={batchId} onChange={(e) => setBatchId(e.target.value)}>{batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        {mode === "one" ? (
          <>
            <label className="field"><span>Full name</span><input value={name} onChange={(e) => setName(e.target.value)} required autoFocus /></label>
            <label className="field"><span>Email (their login)</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
            <label className="field"><span>Password <small className="faint">leave blank to generate one</small></span><input value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} placeholder="At least 6 characters" /></label>
          </>
        ) : (
          <label className="field"><span>One student per line: <code>Name, email</code> <small className="faint">(add <code>, password</code> to choose one; otherwise generated)</small></span>
            <textarea value={bulk} onChange={(e) => setBulk(e.target.value)} rows={8} placeholder={"Riya Verma, riya@school.com\nSam Lee, sam@school.com, mypass123"} required autoFocus spellCheck={false} />
          </label>
        )}
        {err && <div className="form-err" role="alert" style={{ whiteSpace: "pre-line" }}>{err}</div>}
        <div className="modal-actions"><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy && <Loader2 size={14} className="spin" />}Create logins</button></div>
      </form>
    </Modal>
  );
}

function CredsDialog({ title, rows, skipped, onClose }: { title: string; rows: Cred[]; skipped?: { email: string; reason: string }[]; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const text = rows.map((r) => `${r.name}\t${r.email}\t${r.password}`).join("\n");
  return (
    <Modal title={title} onClose={onClose} wide>
      <p className="muted small">Share these with the students now. Passwords are stored hashed, so this is the only time they're shown.</p>
      <div className="table creds">
        <div className="t-row t-head"><span>Name</span><span>Email</span><span>Password</span></div>
        {rows.map((r) => <div key={r.email} className="t-row"><span>{r.name}</span><span>{r.email}</span><span><code>{r.password}</code></span></div>)}
      </div>
      {skipped && skipped.length > 0 && <div className="form-err" style={{ whiteSpace: "pre-line" }}>Skipped:{"\n"}{skipped.map((s) => `${s.email}: ${s.reason}`).join("\n")}</div>}
      <div className="modal-actions">
        <button className="btn" onClick={() => { void navigator.clipboard?.writeText(text).then(() => setCopied(true)); }}><Copy size={14} />{copied ? "Copied" : "Copy all"}</button>
        <button className="btn" onClick={() => downloadCsv("student-logins.csv", [["Name", "Email", "Password"], ...rows.map((r) => [r.name, r.email, r.password])])}><Download size={14} />CSV</button>
        <button className="btn btn-primary" onClick={onClose}>Done</button>
      </div>
    </Modal>
  );
}

function ResetDialog({ s, onClose, onReset }: { s: StudentRow; onClose: () => void; onReset: (s: StudentRow, pw: string) => Promise<void> }) {
  const [pw, setPw] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => { e.preventDefault(); setErr(""); setBusy(true); try { await onReset(s, pw.trim()); } catch (x) { setErr((x as Error).message); setBusy(false); } };
  return (
    <Modal title={`Reset password for ${s.name}`} onClose={onClose}>
      <form onSubmit={go} className="stack">
        <p className="muted small">{s.email}. They will be signed out everywhere.</p>
        <label className="field"><span>New password <small className="faint">leave blank to generate one</small></span><input value={pw} onChange={(e) => setPw(e.target.value)} minLength={6} placeholder="At least 6 characters" autoFocus autoComplete="off" /></label>
        {err && <div className="form-err" role="alert">{err}</div>}
        <div className="modal-actions"><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy && <Loader2 size={14} className="spin" />}Reset password</button></div>
      </form>
    </Modal>
  );
}

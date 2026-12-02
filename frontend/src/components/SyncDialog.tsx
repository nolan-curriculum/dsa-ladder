import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Copy, Loader2, RefreshCw, X } from "lucide-react";
import { fetchLeetCode } from "../lib/leetcode";
import { useProgress } from "../store";
import { ALL_PROBLEMS } from "../data/curriculum";

const SNIPPET = `fetch("/api/problems/all/").then(r=>r.json()).then(d=>{const s=d.stat_status_pairs.filter(p=>p.status==="ac").map(p=>p.stat.question__title_slug);copy(JSON.stringify(s));console.log(s.length+" solved problems copied")})`;

/** Accepts a JSON array of slugs, the raw /api/problems/all/ response, LeetCode URLs, or plain slugs. */
export function parseSolved(text: string): string[] {
  const t = text.trim();
  if (!t) return [];
  try {
    const j = JSON.parse(t);
    if (Array.isArray(j)) return j.filter((x) => typeof x === "string");
    if (j?.stat_status_pairs) return j.stat_status_pairs.filter((p: { status: string }) => p.status === "ac").map((p: { stat: { question__title_slug: string } }) => p.stat.question__title_slug);
  } catch { /* not JSON: fall through */ }
  const urls = [...t.matchAll(/leetcode\.com\/problems\/([a-z0-9-]+)/gi)].map((m) => m[1].toLowerCase());
  return urls.length ? urls : t.split(/[\s,"'\[\]]+/).map((x) => x.toLowerCase()).filter((x) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(x));
}

export function useSync() {
  const { data, markSolvedBulk, setLc } = useProgress();
  const [state, setState] = useState<{ busy: boolean; error: string | null; note: string | null }>({ busy: false, error: null, note: null });

  const sync = async (username: string) => {
    setState({ busy: true, error: null, note: null });
    try {
      const r = await fetchLeetCode(username);
      const added = markSolvedBulk(r.matchedIds, r.when);
      setLc({ username: r.username, syncedAt: Date.now(), fetched: r.fetched });
      const partial = r.fetched < r.profileSolved;
      setState({
        busy: false, error: null,
        note: `Fetched ${r.fetched} of your ${r.profileSolved} solved problems. ${r.matchedIds.length} are on this ladder (${added} newly marked solved).` +
          (partial ? " LeetCode only exposes your most recent accepted submissions publicly, so older solves must be marked manually." : ""),
      });
    } catch (e) { setState({ busy: false, error: (e as Error).message, note: null }); }
  };
  return { sync, ...state, saved: data.lc };
}

export default function SyncDialog({ onClose, sync, busy, error, note }: { onClose: () => void } & ReturnType<typeof useSync>) {
  const { data, markSolvedBulk } = useProgress();
  const [pasted, setPasted] = useState("");
  const [imp, setImp] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState(data.lc.username);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const synced = data.lc.syncedAt ? new Date(data.lc.syncedAt).toLocaleString() : null;

  return (
    <div className="modal-scrim" onMouseDown={onClose}>
      <form className="modal" role="dialog" aria-modal="true" aria-labelledby="sync-title" onMouseDown={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); if (name.trim()) sync(name); }}>
        <div className="modal-head">
          <h2 id="sync-title">Sync with LeetCode</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        <p className="muted small">Enter your LeetCode username. Problems you've already solved are marked as solved here, so you can skip them. Your profile must be public.</p>
        <label className="field">
          <span>Username</span>
          <input ref={ref} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. your-handle" autoComplete="off" spellCheck={false} />
        </label>
        <button className="btn btn-primary block" disabled={busy || !name.trim()}>
          {busy ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />}{data.lc.username ? "Sync now" : "Connect & sync"}
        </button>
        {error && <div className="notice notice-err" role="alert">{error}</div>}
        {note && <div className="notice notice-ok"><CheckCircle2 size={15} /><span>{note}</span></div>}
        <details className="import" open={!!imp || undefined}>
          <summary>Missing older solves? Import your full list</summary>
          <p className="muted small">LeetCode's public API only returns recent submissions. To import everything, run this once in the console of a logged-in leetcode.com tab (DevTools → Console). It copies your solved list to the clipboard; nothing leaves your browser.</p>
          <div className="snippet">
            <code>{SNIPPET}</code>
            <button type="button" className="btn sm" onClick={() => { navigator.clipboard?.writeText(SNIPPET); setCopied(true); setTimeout(() => setCopied(false), 1500); }}><Copy size={12} />{copied ? "Copied" : "Copy"}</button>
          </div>
          <textarea className="notes" rows={3} value={pasted} onChange={(e) => { setPasted(e.target.value); setImp(null); }} placeholder='Paste the result here, e.g. ["two-sum","contains-duplicate", …]' />
          <button type="button" className="btn block" disabled={!pasted.trim()} onClick={() => {
            const slugs = new Set(parseSolved(pasted));
            const ids = ALL_PROBLEMS.filter((p) => p.lc && slugs.has(p.lc)).map((p) => p.id);
            const added = markSolvedBulk(ids, {});
            setImp(slugs.size === 0 ? "Couldn't find any problem names in that text." : `Found ${slugs.size} solved problems · ${ids.length} are on this ladder · ${added} newly marked solved.`);
          }}>Import solved problems</button>
          {imp && <div className={"notice " + (imp.startsWith("Couldn't") ? "notice-err" : "notice-ok")}>{imp}</div>}
        </details>
        {synced && !note && <p className="hint-sm">Last synced {synced} · {data.lc.fetched} accepted problems fetched · {ALL_PROBLEMS.filter((p) => data.status[p.id] === "solved").length} solved here.</p>}
      </form>
    </div>
  );
}

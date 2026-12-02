import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, CircleDashed, CircleDot, Clock3, XCircle } from "lucide-react";
import { type SubState, SUB_LABEL, dueInfo } from "../lib/format";
import type { Submission } from "../lib/api";

/** Load data from the API with loading / error / reload. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reload = useCallback(() => { setLoading(true); fn().then((d) => { setData(d); setError(""); }).catch((e: Error) => setError(e.message)).finally(() => setLoading(false)); }, deps);
  useEffect(reload, [reload]);
  return { data, error, loading, reload, setData };
}

export function LoadState({ loading, error, data, reload }: { loading: boolean; error: string; data: unknown; reload: () => void }) {
  if (data) return null;
  if (loading) return <div className="skeleton" aria-busy="true"><i /><i /><i /></div>;
  return <div className="empty"><AlertCircle size={18} /><p>{error || "Nothing here."}</p><button className="btn sm" onClick={reload}>Try again</button></div>;
}

export function Empty({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return <div className="empty">{icon}<b>{title}</b>{children && <p>{children}</p>}</div>;
}

export function SubIcon({ state, size = 16 }: { state: SubState; size?: number }) {
  const p = { size, strokeWidth: 2 };
  if (state === "passed") return <CheckCircle2 {...p} className="si-solved" />;
  if (state === "partial") return <XCircle {...p} className="si-revisit" />;
  if (state === "manual") return <CircleDot {...p} className="si-attempted" />;
  return <CircleDashed {...p} className="si-todo" />;
}

export function SubChip({ s, state }: { s?: Submission; state: SubState }) {
  const text = state === "passed" || state === "partial" ? `${s!.passed}/${s!.total} passed` : SUB_LABEL[state];
  return <span className={"sub-chip st-" + state}><SubIcon state={state} size={13} />{text}</span>;
}

export function DueChip({ dueAt, startAt }: { dueAt: number | null; startAt?: number | null }) {
  const d = dueInfo(dueAt, startAt);
  return <span className={"due-chip due-" + d.tone}><Clock3 size={12} />{d.label}</span>;
}

export function Progress({ value, max, tone }: { value: number; max: number; tone?: "ok" }) {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return <div className={"bar" + (tone ? " bar-" + tone : "")} role="progressbar" aria-valuenow={value} aria-valuemax={max}><i style={{ width: pct + "%" }} /></div>;
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f);
  }, [onClose]);
  return (
    <div className="modal-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={wide ? { maxWidth: 640 } : undefined} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close">✕</button></div>
        {children}
      </div>
    </div>
  );
}

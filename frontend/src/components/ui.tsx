import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Circle, CircleDashed, RotateCw, CheckCircle2 } from "lucide-react";
import { STATUS_LABEL, useProgress, type Status } from "../store";
import type { Difficulty, Problem, Topic } from "../data/curriculum";

export const StatusIcon = ({ s, size = 15 }: { s: Status; size?: number }) => {
  const props = { size, strokeWidth: 2, className: "si si-" + s };
  if (s === "solved") return <CheckCircle2 {...props} />;
  if (s === "attempted") return <CircleDashed {...props} />;
  if (s === "revisit") return <RotateCw {...props} />;
  return <Circle {...props} />;
};

export function StatusMenu({ id, compact }: { id: string; compact?: boolean }) {
  const { statusOf, setStatus } = useProgress();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const s = statusOf(id);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="menu" ref={ref}>
      <button className={"status-btn s-" + s} onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open}>
        <StatusIcon s={s} />{!compact && <span>{STATUS_LABEL[s]}</span>}<ChevronDown size={13} className="chev" />
      </button>
      {open && (
        <ul className="menu-list" role="listbox">
          {(Object.keys(STATUS_LABEL) as Status[]).map((k) => (
            <li key={k}>
              <button role="option" aria-selected={k === s} onClick={() => { setStatus(id, k); setOpen(false); }}>
                <StatusIcon s={k} /><span>{STATUS_LABEL[k]}</span>{k === s && <Check size={13} className="tick" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export const Diff = ({ d }: { d: Difficulty }) => <span className={"diff diff-" + d.toLowerCase()}><i />{d}</span>;

/** One segment per problem, coloured by status. */
export function Segments({ topic, className = "" }: { topic: Topic; className?: string }) {
  const { statusOf } = useProgress();
  return (
    <div className={"segs " + className} aria-hidden>
      {topic.problems.map((p: Problem) => <i key={p.id} className={"seg s-" + statusOf(p.id)} />)}
    </div>
  );
}

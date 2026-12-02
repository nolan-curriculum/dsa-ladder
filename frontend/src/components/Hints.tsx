import { Lightbulb, Lock, RotateCcw } from "lucide-react";
import { HINTS } from "../data/hints";
import { useProgress } from "../store";

const TITLES = ["Which idea to think about", "The approach, in words", "The tricky detail"];

export default function Hints({ id }: { id: string }) {
  const { data, setHints } = useProgress();
  const hints = HINTS[id];
  if (!hints) return null;
  const shown = Math.min(data.hints[id] ?? 0, 3);

  return (
    <section className="hints" aria-label="Hints">
      <div className="hints-head">
        <h3 className="label"><Lightbulb size={13} />Hints</h3>
        <span className="hints-meter" aria-hidden>{[0, 1, 2].map((n) => <i key={n} className={n < shown ? "on" : ""} />)}</span>
        <span className="hints-count tnum">{shown}/3</span>
        {shown > 0 && <button className="hints-reset" onClick={() => setHints(id, 0)} title="Hide all hints"><RotateCcw size={12} />Hide</button>}
      </div>
      <p className="hint-sm hints-note">Each hint gives a bit more. None of them contains the solution.</p>
      <ol>
        {hints.map((h, n) => {
          const open = n < shown, next = n === shown;
          return (
            <li key={n} className={open ? "open" : next ? "next" : "locked"}>
              {open ? (
                <div className="hint-body">
                  <div className="hint-title"><span className="hint-n">{n + 1}</span>{TITLES[n]}</div>
                  <p>{h}</p>
                </div>
              ) : (
                <button disabled={!next} onClick={() => setHints(id, n + 1)}>
                  <span className="hint-n">{n + 1}</span>
                  <span className="hint-lbl">{next ? `Reveal hint ${n + 1}` : `Hint ${n + 1}`}<small>{TITLES[n]}</small></span>
                  {!next && <Lock size={13} />}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

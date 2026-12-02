import { AlertTriangle, ChevronDown, Lightbulb } from "lucide-react";
import Value from "./Value";
import type { Slot } from "../lib/spec";

interface Props {
  label: string;
  args: unknown[];
  slots: Slot[];
  expected: unknown;
  /** undefined when the case threw before returning */
  result?: { ok: boolean; actual: unknown; note: string | null };
  noExpected?: boolean;
  error?: { msg: string; line: number | null } | null;
  out?: string;
}

const Check = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path className="draw" d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);
const Cross = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
    <path className="draw" d="M6.5 6.5l11 11" /><path className="draw d2" d="M17.5 6.5l-11 11" />
  </svg>
);
const Eye = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path className="draw" d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="2.6" />
  </svg>
);

export default function ResultCard({ label, args, slots, expected, result, noExpected, error, out }: Props) {
  const state = error ? "err" : noExpected ? "info" : result?.ok ? "pass" : "fail";
  const title = { err: "Runtime error", info: "Your output", pass: "Accepted", fail: "Wrong answer" }[state];
  const sub = { err: "Your code raised an error before returning.", info: "No expected output was set for this case.", pass: "Your output matches the expected output.", fail: "Your output is different from the expected output." }[state];

  return (
    <div className={"rc rc-" + state}>
      <div className="rc-head">
        <div className="rc-badge">{state === "pass" ? <Check /> : state === "fail" ? <Cross /> : state === "err" ? <AlertTriangle size={24} /> : <Eye />}</div>
        <div className="rc-ttl"><div className="rc-title">{title}</div><div className="rc-sub">{sub}</div></div>
        <span className="rc-label">{label}</span>
      </div>

      <div className="rc-inputs">
        <div className="rc-cap">Input</div>
        {args.map((a, i) => (
          <div className="rc-row" key={i}><code>{slots[i]?.names.join(", ") ?? "input"}</code><Value v={a} compact /></div>
        ))}
      </div>

      {error ? (
        <div className="rc-error"><b>{error.msg}</b>{error.line ? <span>line {error.line}</span> : null}</div>
      ) : result && (
        <div className={"rc-cols" + (noExpected ? " single" : "")}>
          {!noExpected && (
            <div className="rc-col">
              <div className="rc-cap">Expected output</div>
              <div className="rc-box exp"><Value v={expected} /></div>
            </div>
          )}
          <div className="rc-col">
            <div className="rc-cap">Your output</div>
            <div className={"rc-box " + (noExpected ? "neutral" : result.ok ? "ok" : "bad")}><Value v={result.actual} other={noExpected ? undefined : expected} /></div>
          </div>
        </div>
      )}

      {result?.note && <div className="rc-note"><Lightbulb size={15} /><span>{result.note}</span></div>}

      {out ? (
        <details className="rc-out" open>
          <summary><ChevronDown size={14} />Your console output</summary>
          <pre>{out}</pre>
        </details>
      ) : null}
    </div>
  );
}

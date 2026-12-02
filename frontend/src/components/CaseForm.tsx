import { useState } from "react";
import { FIELDS, dummyExpected, kindOf, parseKind, type Kind, type Slot, type StoredCase } from "../lib/spec";

interface Props { slots: Slot[]; expectedKind: Kind; onAdd: (c: StoredCase) => void; onCancel: () => void }

export default function CaseForm({ slots, expectedKind, onAdd, onCancel }: Props) {
  const [argVals, setArgVals] = useState<string[][]>(() => slots.map((s) => FIELDS[s.kind].map(() => "")));
  const [expVals, setExpVals] = useState<string[]>(() => FIELDS[expectedKind].map(() => ""));
  const [hasExpected, setHasExpected] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const set = (i: number, j: number, v: string) => setArgVals((a) => a.map((row, n) => (n === i ? row.map((x, m) => (m === j ? v : x)) : row)));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const args = slots.map((s, i) => parseKind(s.kind, argVals[i]));
      const expected = hasExpected ? parseKind(expectedKind, expVals) : dummyExpected(expectedKind);
      void kindOf; // (kind inference lives in spec.ts)
      onAdd({ args, expected, noExpected: !hasExpected });
    } catch (err) { setError((err as Error).message); }
  };

  return (
    <form className="case-form" onSubmit={submit}>
      <div className="cf-title">New test case</div>
      {slots.map((s, i) => (
        <fieldset key={i}>
          <legend>{s.names.join(", ")}</legend>
          {FIELDS[s.kind].map((f, j) => (
            <label key={j}><span>{f.label}</span>
              <input value={argVals[i][j]} onChange={(e) => set(i, j, e.target.value)} placeholder={f.hint} spellCheck={false} autoComplete="off" />
            </label>
          ))}
        </fieldset>
      ))}
      <fieldset>
        <legend>Expected output</legend>
        <label className="cf-check"><input type="checkbox" checked={hasExpected} onChange={(e) => setHasExpected(e.target.checked)} /> Check my answer against an expected output</label>
        {hasExpected ? FIELDS[expectedKind].map((f, j) => (
          <label key={j}><span>{f.label}</span>
            <input value={expVals[j]} onChange={(e) => setExpVals((v) => v.map((x, m) => (m === j ? e.target.value : x)))} placeholder={f.hint} spellCheck={false} autoComplete="off" />
          </label>
        )) : <p className="muted small">Your function's output will just be shown, with no pass/fail.</p>}
      </fieldset>
      {error && <div className="notice notice-err" role="alert">{error}</div>}
      <div className="cf-actions">
        <button type="button" className="btn btn-quiet sm" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary sm">Add case</button>
      </div>
    </form>
  );
}

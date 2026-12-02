import type { Problem } from "../data/curriculum";
import type { Lang } from "../lib/runner";
import { argSlots, describe, jsSignature, paramDocs, pySignature, returnDoc } from "../lib/spec";
import { COMPLEXITY } from "../data/complexity";

const DEFAULT_CONS = ["0 <= number of nodes <= 10^4", "-10^5 <= Node.val <= 10^5"];

export default function Statement({ p, lang }: { p: Problem; lang: Lang }) {
  if (!p.statement) return null;
  if (!p.spec) return <TextStatement p={p} />;
  const js = lang === "javascript";
  const spec = p.spec;
  const params = paramDocs(spec, js);
  const ret = returnDoc(spec, js);
  const slots = argSlots(spec, js);
  const hasList = slots.some((s) => ["ll", "dl", "node", "dlnode", "y", "cyc", "rl", "fl"].includes(s.kind));
  const design = spec.check === "design" && !!spec.starter;
  const cons = p.constraints ?? (hasList ? DEFAULT_CONS : []);

  const kinds = new Set(slots.map((x) => x.kind));
  const notes: string[] = [];
  if (kinds.has("node") || kinds.has("dlnode")) notes.push("The list is built for you. Your function receives only that one node. There is no target value to search for: the node you receive is the target. Nothing before it can be reached.");
  if (kinds.has("cyc")) notes.push("pos is not a parameter. It only describes how the test list was built: the last node links back to the node at index pos (-1 = no cycle).");
  if (kinds.has("y")) notes.push("The two lists share the bracketed part. It is the very same nodes, not copies with equal values.");
  if (spec.check === "head") notes.push("Nothing is returned. After your function runs, the list is checked.");
  if (kinds.has("tree")) notes.push("The tree is built for you from the level-order list shown in the tests (null means no child). Your function receives the root as a TreeNode with val, left and right.");
  if (kinds.has("guess")) notes.push("A function guess(num) is already defined for you. It returns -1 if num is higher than the picked number, 1 if num is lower, and 0 if num is the picked number. The picked number is hidden from your code.");
  if (spec.check === "inplace") notes.push("Change the array in place; do not build a new one. The tests look at the same array you were given" + (spec.tests[0]?.expected && typeof spec.tests[0].expected === "object" && "ret" in (spec.tests[0].expected as { inplace: object }).inplace ? ", and at the number you return." : "."));
  if (spec.check === "bst") notes.push("Several different trees can be correct. Any valid binary search tree that holds the right values is accepted.");
  if (spec.check === "inner") notes.push("The order of the numbers inside each list does not matter, but the two lists must stay in the order described.");
  if (kinds.has("tn")) notes.push("p and q are real nodes of that tree, not numbers. Return the actual node, not a copy.");
  if (kinds.has("graph")) notes.push("The graph is built for you. You receive the node with value 1, as a Node with val and neighbors. The list in the tests is only how the graph is described.");
  if (spec.check === "unordered" || spec.check === "unordered2") notes.push("The order of your answer does not matter" + (spec.check === "unordered2" ? ": neither the order of the groups nor the order inside each group." : "."));
  if (design) notes.push("Your class is created and called with the operations listed in each test, in order. The output is the value every call returned (null when nothing is returned).");

  return (
    <div className="statement">
      <h3 className="label">Description</h3>
      <p className="body">{p.statement}</p>

      {COMPLEXITY[p.slug] && (
        <div className="cx" aria-label="Expected complexity">
          <div className="cx-row"><span className="cx-label">Target complexity</span><span>Time <b className="mono">{COMPLEXITY[p.slug][0]}</b></span><span>Space <b className="mono">{COMPLEXITY[p.slug][1]}</b></span></div>
          {COMPLEXITY[p.slug][2] && <small>{COMPLEXITY[p.slug][2]}</small>}
          {spec.tests.some((t) => t.perf) && <small className="cx-warn">This problem is also tested on large inputs. A slower approach is stopped with <b>Time Limit Exceeded</b>.</small>}
        </div>
      )}

      <h3 className="label">{design ? "Class" : "Function"}</h3>
      <pre className="sig mono">{design ? (js ? spec.starter!.js : spec.starter!.py).trimEnd() : js ? jsSignature(spec.fn, spec) : pySignature(spec.fn, spec)}</pre>
      {!design && (
        <ul className="params">
          {params.map((x) => (
            <li key={x.name}><code>{x.name}</code><span className="ptype mono">{x.type}</span><span>{x.desc}</span></li>
          ))}
          <li><b>returns</b><span className="ptype mono">{ret.type}</span><span>{ret.desc}</span></li>
        </ul>
      )}

      <h3 className="label">Examples</h3>
      {spec.tests.slice(0, 3).map((tc, n) => (
        <div className="example" key={n}>
          <div className="ex-title">Example {n + 1}</div>
          {tc.args.map((a, i) => (
            <div key={i}><span>{slots[i].names.join(", ")}</span>{describe(a)}</div>
          ))}
          <div className="ex-out"><span>{spec.check === "head" ? "list after" : "output"}</span>{describe(tc.expected, !!spec.rtype?.includes("float"))}</div>
          {spec.explain?.[n] && <div><span>why</span>{spec.explain[n]}</div>}
        </div>
      ))}

      {notes.length > 0 && <ul className="ex-notes">{notes.map((n) => <li key={n}>{n}</li>)}</ul>}

      {cons.length > 0 && (
        <>
          <h3 className="label">Constraints</h3>
          <ul className="cons">{cons.map((c) => <li key={c}>{c}</li>)}</ul>
        </>
      )}
    </div>
  );
}

function TextStatement({ p }: { p: Problem }) {
  return (
    <div className="statement">
      <h3 className="label">Description</h3>
      <p className="body">{p.statement}</p>

      {p.examples && p.examples.length > 0 && (
        <>
          <h3 className="label">Examples</h3>
          {p.examples.map((ex, n) => (
            <div className="example" key={n}>
              <div className="ex-title">Example {n + 1}</div>
              <div><span>input</span><span style={{ whiteSpace: "pre-wrap" }}>{ex.input}</span></div>
              <div className="ex-out"><span>output</span>{ex.output}</div>
              {ex.note && <div><span>why</span>{ex.note}</div>}
            </div>
          ))}
        </>
      )}

      {p.constraints && p.constraints.length > 0 && (
        <>
          <h3 className="label">Constraints</h3>
          <ul className="cons">{p.constraints.map((c) => <li key={c}>{c}</li>)}</ul>
        </>
      )}
      <ul className="ex-notes"><li>Trees, graphs and class designs can&apos;t be auto-tested in this editor yet. Write and trace your solution here, or submit it on LeetCode.</li></ul>
    </div>
  );
}

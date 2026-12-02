import { Fragment } from "react";
import { describe } from "../lib/spec";

interface Seq { items: (string | number)[]; arrow: string; terminal: boolean; given?: number }

/** A value that is drawn as a row of boxes (linked list / array), or null if it is a plain scalar or complex value. */
function seqOf(v: unknown): Seq | null {
  if (Array.isArray(v)) return { items: v as number[], arrow: "", terminal: false };
  if (v && typeof v === "object") {
    const o = v as Record<string, any>;
    if ("ll" in o) return { items: o.ll, arrow: "→", terminal: true };
    if ("dl" in o) return { items: o.dl, arrow: "⇄", terminal: true };
    if ("bottomlist" in o) return { items: o.bottomlist, arrow: "↓", terminal: true };
    if ("node" in o) return { items: o.node.vals, arrow: "→", terminal: true, given: o.node.idx };
    if ("dlnode" in o) return { items: o.dlnode.vals, arrow: "⇄", terminal: true, given: o.dlnode.idx };
  }
  return null;
}

interface TNode { val: number; l?: TNode; r?: TNode }
function buildTree(a: (number | null)[]): TNode | undefined {
  if (!a.length || a[0] === null) return undefined;
  const root: TNode = { val: a[0] }, q = [root];
  let i = 1, qi = 0;
  while (qi < q.length && i < a.length) {
    const cur = q[qi++];
    if (i < a.length && a[i] !== null) { cur.l = { val: a[i] as number }; q.push(cur.l); } i++;
    if (i < a.length && a[i] !== null) { cur.r = { val: a[i] as number }; q.push(cur.r); } i++;
  }
  return root;
}
/** path ("", "L", "LR"…) -> value, so two trees can be compared node by node */
function paths(n: TNode | undefined, p = "", out = new Map<string, number>()) { if (n) { out.set(p, n.val); paths(n.l, p + "L", out); paths(n.r, p + "R", out); } return out; }

function TreeView({ list, other }: { list: (number | null)[]; other?: (number | null)[] }) {
  const root = buildTree(list);
  if (!root) return <span className="vscalar faint">empty tree</span>;
  const nodes: { p: string; val: number; x: number; y: number; par?: string }[] = [];
  let x = 0;
  const walk = (n: TNode | undefined, p: string, y: number, par?: string) => {
    if (!n) return;
    walk(n.l, p + "L", y + 1, p);
    nodes.push({ p, val: n.val, x: x++, y, par });
    walk(n.r, p + "R", y + 1, p);
  };
  walk(root, "", 0);
  if (nodes.length > 63) return <span className="vscalar">{JSON.stringify(list)}</span>;
  const ref = other ? paths(buildTree(other)) : null;
  const GX = 34, GY = 42, R = 14, PAD = 6;
  const at = new Map(nodes.map((n) => [n.p, n]));
  const W = Math.max(...nodes.map((n) => n.x)) * GX + R * 2 + PAD * 2, H = Math.max(...nodes.map((n) => n.y)) * GY + R * 2 + PAD * 2;
  const cx = (n: { x: number }) => PAD + R + n.x * GX, cy = (n: { y: number }) => PAD + R + n.y * GY;
  return (
    <svg className="vtree" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={"binary tree " + JSON.stringify(list)}>
      {nodes.filter((n) => n.par !== undefined).map((n) => { const a = at.get(n.par!)!; return <line key={"e" + n.p} x1={cx(a)} y1={cy(a)} x2={cx(n)} y2={cy(n)} />; })}
      {nodes.map((n, i) => {
        const bad = ref !== null && ref.get(n.p) !== n.val;
        return (
          <g key={n.p} className={"tn" + (bad ? " bad" : "")} style={{ animationDelay: `${Math.min(i, 20) * 35}ms` }}>
            <circle cx={cx(n)} cy={cy(n)} r={R} /><text x={cx(n)} y={cy(n)} dy="0.35em" textAnchor="middle">{n.val}</text>
          </g>
        );
      })}
    </svg>
  );
}

interface Props { v: unknown; other?: unknown; compact?: boolean }

/** Renders a test value. When `other` is given, boxes that differ from it are highlighted. */
export default function Value({ v, other, compact }: Props) {
  if (v && typeof v === "object" && "tree" in (v as object)) {
    const o = other && typeof other === "object" && "tree" in (other as object) ? (other as { tree: (number | null)[] }).tree : undefined;
    return <TreeView list={(v as { tree: (number | null)[] }).tree} other={o} />;
  }
  const seq = seqOf(v);
  if (seq) {
    const o = other === undefined ? null : seqOf(other);
    if (seq.items.length === 0) return <span className="vscalar faint">{seq.terminal ? "empty list" : "[ ]"}</span>;
    return (
      <div className={"vis" + (compact ? " compact" : "")}>
        {!seq.terminal && <span className="vbracket">[</span>}
        {seq.items.map((x, i) => {
          const bad = o !== null && o.items[i] !== x;
          return (
            <Fragment key={i}>
              <span className={"vnode" + (bad ? " bad" : "") + (seq.given === i ? " given" : "")} style={{ animationDelay: `${Math.min(i, 14) * 45}ms` }} title={seq.given === i ? "the given node" : undefined}>{String(x)}</span>
              {i < seq.items.length - 1 && seq.arrow && <span className="varrow" style={{ animationDelay: `${Math.min(i, 14) * 45 + 25}ms` }}>{seq.arrow}</span>}
            </Fragment>
          );
        })}
        {seq.terminal && <><span className="varrow">{seq.arrow === "↓" ? "↓" : "→"}</span><span className="vnull">null</span></>}
        {!seq.terminal && <span className="vbracket">]</span>}
        {seq.given !== undefined && <span className="vcap">↑ the node passed to your function: {String(seq.items[seq.given])} (position {seq.given + 1})</span>}
      </div>
    );
  }
  const text = describe(v);
  const bad = other !== undefined && JSON.stringify(other) !== JSON.stringify(v);
  const isNull = v === null || v === undefined || (typeof v === "object" && v !== null && "nodeval" in v && (v as { nodeval: unknown }).nodeval === null);
  return <span className={"vscalar" + (bad ? " bad" : "") + (isNull ? " faint" : "")}>{text}</span>;
}

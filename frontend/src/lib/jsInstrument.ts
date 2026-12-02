/* Rewrites JavaScript so every statement reports (line, variables) to a tracer hook.
 *   stmt;   →   __t(line, () => ({ ...visible vars })); stmt;
 *   function f(){…}  →  function f(){ __enter("f"); try {…} finally { __exit(); } }
 *   return x;  →  return __ret(line, snapshot, x);
 */
import { parse } from "acorn";
import { generate } from "astring";

type N = any; // ESTree nodes: acorn has no precise runtime types here
const FN = new Set(["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"]);
const LOOPS = new Set(["ForStatement", "WhileStatement", "DoWhileStatement", "ForInStatement", "ForOfStatement"]);

const stmt = (code: string): N => (parse(code, { ecmaVersion: "latest", sourceType: "script", allowReturnOutsideFunction: true }) as N).body[0];
const block = (body: N[]): N => ({ type: "BlockStatement", body });

function patternNames(p: N, out: Set<string>) {
  if (!p) return;
  switch (p.type) {
    case "Identifier": out.add(p.name); break;
    case "ObjectPattern": p.properties.forEach((q: N) => patternNames(q.type === "RestElement" ? q.argument : q.value, out)); break;
    case "ArrayPattern": p.elements.forEach((q: N) => patternNames(q, out)); break;
    case "AssignmentPattern": patternNames(p.left, out); break;
    case "RestElement": patternNames(p.argument, out); break;
  }
}

/** Names declared anywhere inside `node`, without descending into nested functions. */
function collect(node: N, out: Set<string>) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) { node.forEach((n) => collect(n, out)); return; }
  switch (node.type) {
    case "VariableDeclaration": node.declarations.forEach((d: N) => patternNames(d.id, out)); break;
    case "FunctionDeclaration": if (node.id) out.add(node.id.name); return;
    case "ClassDeclaration": if (node.id) out.add(node.id.name); return;
    case "FunctionExpression": case "ArrowFunctionExpression": case "ClassExpression": return;
    case "CatchClause": patternNames(node.param, out); break;
  }
  for (const k of Object.keys(node)) if (k !== "type" && k !== "loc") collect(node[k], out);
}

function snapshotCode(names: Set<string>): string {
  const list = [...names].filter((n) => !n.startsWith("__") && n !== "arguments").slice(0, 40);
  return "()=>{const o={};" + list.map((n) => `try{o[${JSON.stringify(n)}]=${n}}catch(e){}`).join("") + "return o}";
}

function transform(node: N, names: Set<string>): void {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) { node.forEach((n) => transform(n, names)); return; }

  // normalise single-statement bodies into blocks so we can inject hooks
  if (node.type === "IfStatement") {
    if (node.consequent.type !== "BlockStatement") node.consequent = block([node.consequent]);
    if (node.alternate && node.alternate.type !== "BlockStatement" && node.alternate.type !== "IfStatement") node.alternate = block([node.alternate]);
  }
  if (LOOPS.has(node.type) && node.body.type !== "BlockStatement") node.body = block([node.body]);

  // function names for the call stack
  if (node.type === "VariableDeclarator" && node.id.type === "Identifier" && node.init && (node.init.type === "ArrowFunctionExpression" || node.init.type === "FunctionExpression")) node.init._name = node.id.name;
  if ((node.type === "Property" || node.type === "MethodDefinition" || node.type === "PropertyDefinition") && node.key?.type === "Identifier" && node.value && FN.has(node.value.type)) node.value._name = node.key.name;
  if (node.type === "AssignmentExpression" && FN.has(node.right.type) && node.left.type === "MemberExpression" && node.left.property.type === "Identifier") node.right._name = node.left.property.name;

  if (FN.has(node.type)) {
    const inner = new Set(names);
    node.params.forEach((p: N) => patternNames(p, inner));
    if (node.body.type !== "BlockStatement") node.body = block([{ type: "ReturnStatement", argument: node.body }]);
    collect(node.body, inner);
    transform(node.params, inner); // default-value expressions
    transform(node.body.body, inner);
    node.body.body = instrumentList(node.body.body, inner);
    const name = node.id?.name ?? node._name ?? "(anonymous)";
    const line = node.loc?.start.line ?? 0;
    node.body = block([
      stmt(`__enter(${JSON.stringify(name)}, ${line});`),
      { type: "TryStatement", block: node.body, handler: null, finalizer: block([stmt("__exit();")]) },
    ]);
    return;
  }

  if (node.type === "ReturnStatement") {
    transform(node.argument, names);
    const wrapped = stmt(`return __ret(${node.loc?.start.line ?? 0}, ${snapshotCode(names)});`);
    if (node.argument) wrapped.argument.arguments.push(node.argument);
    Object.keys(node).forEach((k) => delete node[k]);
    Object.assign(node, wrapped);
    return;
  }

  if (node.type === "BlockStatement" || node.type === "Program" || node.type === "StaticBlock") {
    const inner = new Set(names);
    collect(node.body, inner);
    transform(node.body, inner);
    node.body = instrumentList(node.body, inner);
    return;
  }
  if (node.type === "SwitchCase") {
    transform(node.test, names);
    transform(node.consequent, names);
    node.consequent = instrumentList(node.consequent, names);
    return;
  }
  if (node.type === "CatchClause") {
    const inner = new Set(names);
    patternNames(node.param, inner);
    transform(node.body, inner);
    return;
  }
  for (const k of Object.keys(node)) if (k !== "type" && k !== "loc") transform(node[k], names);
}

function instrumentList(list: N[], names: Set<string>): N[] {
  const out: N[] = [];
  for (const s of list) {
    const skip = s.type === "FunctionDeclaration" || s.type === "ClassDeclaration" || s.type === "EmptyStatement" || s.directive;
    if (!skip && s.loc) out.push(stmt(`__t(${s.loc.start.line}, ${snapshotCode(names)});`));
    out.push(s);
  }
  return out;
}

export function instrument(src: string): string {
  const ast = parse(src, { ecmaVersion: "latest", sourceType: "script", locations: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }) as N;
  transform(ast, new Set());
  return generate(ast);
}

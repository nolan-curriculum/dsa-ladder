import { useEffect, useMemo, useRef } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import { javascript } from "@codemirror/lang-javascript";
import { indentWithTab } from "@codemirror/commands";
import { EditorView, Decoration, keymap, gutterLineClass, GutterMarker, type DecorationSet } from "@codemirror/view";
import { EditorState, StateEffect, StateField, RangeSet } from "@codemirror/state";
import { HighlightStyle, syntaxHighlighting, indentUnit } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";
import { pasteGuard } from "../lib/pasteGuard";

export type Marker = { line: number; kind: "step" | "error" } | null;
const setMarker = StateEffect.define<Marker>();

class LineMarker extends GutterMarker {
  constructor(public elementClass: string) { super(); }
}
const stepGutter = new LineMarker("cm-gutter-step");
const errGutter = new LineMarker("cm-gutter-err");

interface FieldVal { m: Marker; deco: DecorationSet; gutter: RangeSet<GutterMarker> }
const empty: FieldVal = { m: null, deco: Decoration.none, gutter: RangeSet.empty };

const markerField = StateField.define<FieldVal>({
  create: () => empty,
  update(v, tr) {
    let m = v.m, changed = tr.docChanged;
    for (const e of tr.effects) if (e.is(setMarker)) { m = e.value; changed = true; }
    if (!changed) return v;
    if (!m || m.line < 1 || m.line > tr.state.doc.lines) return { ...empty, m };
    const ln = tr.state.doc.line(m.line);
    const cls = m.kind === "error" ? "cm-line-err" : "cm-line-step";
    return {
      m,
      deco: Decoration.set([Decoration.line({ class: cls }).range(ln.from)]),
      gutter: RangeSet.of([(m.kind === "error" ? errGutter : stepGutter).range(ln.from)]),
    };
  },
  provide: (f) => [EditorView.decorations.from(f, (v) => v.deco), gutterLineClass.from(f, (v) => v.gutter)],
});

const theme = EditorView.theme({
  "&": { backgroundColor: "var(--editor-bg)", color: "var(--text)", height: "100%", fontSize: "13px" },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "1.65", overflow: "auto", fontVariantLigatures: "none", fontFeatureSettings: "\"liga\" 0, \"calt\" 0" },
  ".cm-content": { padding: "10px 0", caretColor: "var(--text)" },
  ".cm-line": { padding: "0 16px 0 8px" },
  ".cm-gutters": { backgroundColor: "var(--editor-bg)", color: "var(--text-faint)", border: "none", paddingLeft: "4px" },
  ".cm-lineNumbers .cm-gutterElement": { padding: "0 10px 0 6px", minWidth: "28px" },
  ".cm-activeLine": { backgroundColor: "transparent" },
  ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--text-muted)" },
  ".cm-selectionBackground, &.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground": { backgroundColor: "var(--selection) !important" },
  ".cm-cursor": { borderLeftColor: "var(--text)" },
  ".cm-line-step": { backgroundColor: "var(--step-bg)", boxShadow: "inset 2px 0 0 var(--accent)" },
  ".cm-line-err": { backgroundColor: "var(--err-bg)", boxShadow: "inset 2px 0 0 var(--danger)" },
  ".cm-gutter-step": { color: "var(--accent) !important", fontWeight: 600 },
  ".cm-gutter-err": { color: "var(--danger) !important", fontWeight: 600 },
});

const highlight = syntaxHighlighting(HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.operatorKeyword, t.definitionKeyword, t.moduleKeyword], color: "var(--syn-keyword)" },
  { tag: [t.string, t.special(t.string)], color: "var(--syn-string)" },
  { tag: [t.number, t.bool, t.null], color: "var(--syn-number)" },
  { tag: [t.comment, t.lineComment], color: "var(--syn-comment)", fontStyle: "italic" },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.definition(t.function(t.variableName))], color: "var(--syn-func)" },
  { tag: [t.className, t.typeName], color: "var(--syn-class)" },
  { tag: [t.self, t.atom], color: "var(--syn-keyword)" },
]));

interface Props {
  lang?: "python" | "javascript";
  value: string; onChange?: (v: string) => void; readOnly?: boolean; marker?: Marker;
  /** Assignments: text from outside the editor cannot be pasted or dropped in. Copying and pasting inside the editor still works. */
  noPaste?: boolean;
  onBlocked?: (what: "paste" | "drop") => void;
}

export default function CodeEditor({ value, onChange, readOnly, marker = null, lang = "python", noPaste = false, onBlocked }: Props) {
  const view = useRef<EditorView | null>(null);
  const blocked = useRef(onBlocked);
  blocked.current = onBlocked;
  const guard = useMemo(() => (noPaste ? pasteGuard(() => blocked.current?.("paste")) : []), [noPaste]);
  // Language grammar drives auto-indent: Python indents 4 spaces, JavaScript 2. Tab / Shift-Tab indent and outdent.
  const extensions = useMemo(() => [
    lang === "python" ? python() : javascript(),
    indentUnit.of(lang === "python" ? "    " : "  "),
    EditorState.tabSize.of(lang === "python" ? 4 : 2),
    keymap.of([indentWithTab]),
    theme, highlight, markerField, guard,
  ], [lang, guard]);

  useEffect(() => {
    const v = view.current; if (!v) return;
    const effects: StateEffect<unknown>[] = [setMarker.of(marker)];
    if (marker && marker.line <= v.state.doc.lines) {
      effects.push(EditorView.scrollIntoView(v.state.doc.line(marker.line).from, { y: "nearest", yMargin: 40 }));
    }
    v.dispatch({ effects });
  }, [marker?.line, marker?.kind, readOnly]);

  return (
    <CodeMirror
      value={value}
      height="100%"
      theme="none"
      readOnly={readOnly}
      editable={!readOnly}
      extensions={extensions}
      onChange={onChange}
      onCreateEditor={(v) => { view.current = v; if (marker) v.dispatch({ effects: setMarker.of(marker) }); }}
      basicSetup={{ foldGutter: false, highlightActiveLine: false, dropCursor: false, allowMultipleSelections: false, indentOnInput: true, autocompletion: false }}
      style={{ height: "100%" }}
    />
  );
}

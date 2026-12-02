import { EditorView } from "@codemirror/view";

/** What was last copied or cut from inside the editor. Only this exact text may be pasted back when pasting is restricted. */
let ownClip = "";
const norm = (t: string) => t.replace(/\r\n/g, "\n").trimEnd();
const selectedText = (v: EditorView) => {
  const { state } = v, r = state.selection.main;
  return r.empty ? state.doc.lineAt(r.head).text : state.selection.ranges.map((x) => state.sliceDoc(x.from, x.to)).join(state.lineBreak);
};

/**
 * Editor extension for assignments: text that comes from outside the editor cannot be pasted or dropped in.
 * Copying, cutting and pasting code inside the editor still works, so students can move their own lines around.
 */
export function pasteGuard(onBlocked: () => void) {
  return EditorView.domEventHandlers({
    copy: (_e, v) => { ownClip = selectedText(v); return false; },
    cut: (_e, v) => { ownClip = selectedText(v); return false; },
    paste: (e) => {
      const text = e.clipboardData?.getData("text/plain") ?? "";
      if (text && ownClip && norm(text) === norm(ownClip)) return false;   // code copied from this editor
      e.preventDefault(); onBlocked(); return true;
    },
    drop: (e) => { e.preventDefault(); onBlocked(); return true; },
    beforeinput: (e) => {
      // inserts that arrive without a paste event (drag and drop, middle-click paste, "insert from yank")
      if (/^insertFrom(Drop|Yank)/.test(e.inputType)) { e.preventDefault(); onBlocked(); return true; }
      return false;
    },
  });
}

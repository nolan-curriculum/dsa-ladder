const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// ---------- state (persisted in localStorage) ----------
const KEY = "dsa-ladder-v1";
const blank = () => ({ read: {}, status: {}, notes: {}, code: {} });
let S;
try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { S = blank(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

const STATUSES = [["todo", "Not started"], ["attempted", "Attempted"], ["solved", "Solved"], ["revisit", "Revisit"]];
const statusOf = (pid) => S.status[pid] || "todo";
const allProblems = () => TOPICS.flatMap((t) => t.problems);
const findProblem = (id) => allProblems().find((p) => p.id === id);
const topicOf = (id) => TOPICS.find((t) => t.id === id);
const solvedIn = (t) => t.problems.filter((p) => statusOf(p.id) === "solved").length;

// ---------- sidebar ----------
function renderSidebar(activeTopic) {
  const all = allProblems(), done = all.filter((p) => statusOf(p.id) === "solved").length;
  $("#overall").innerHTML = `${done} / ${all.length} solved<div class="bar"><i style="width:${(done / all.length) * 100}%"></i></div>`;
  $("#topic-nav").innerHTML = TOPICS.map((t, i) =>
    `<a href="#/topic/${t.id}" class="${t.id === activeTopic ? "active" : ""}">
       <div class="meta"><span>${i + 1}. ${esc(t.title)}</span><small>${S.read[t.id] ? "✓ " : ""}${solvedIn(t)}/${t.problems.length}</small></div></a>`).join("");
}

// ---------- views ----------
function viewHome() {
  const all = allProblems();
  const c = (s) => all.filter((p) => statusOf(p.id) === s).length;
  const next = TOPICS.find((t) => !S.read[t.id] || solvedIn(t) < t.problems.length);
  $("#main").innerHTML = `
    <h1>DSA Ladder</h1>
    <p class="sub">Read the topic → climb its problem ladder → each problem builds on the previous one. Solve on LeetCode, track here, dry-run your code line by line.</p>
    <div class="stats">
      <div class="stat"><b>${c("solved")}</b>Solved</div>
      <div class="stat"><b>${c("attempted")}</b>Attempted</div>
      <div class="stat"><b>${c("revisit")}</b>Revisit</div>
      <div class="stat"><b>${all.length - c("solved") - c("attempted") - c("revisit")}</b>Not started</div>
    </div>
    ${next ? `<p><a class="btn" href="#/topic/${next.id}">Continue: ${esc(next.title)} →</a></p>` : "<p>🎉 Everything solved!</p>"}
    <h2>Roadmap</h2>
    <div class="topic-grid">${TOPICS.map((t, i) => `
      <a class="topic-card" href="#/topic/${t.id}">
        <b>${i + 1}. ${esc(t.title)}</b>
        <div class="why">${esc(t.blurb)}</div>
        <div class="bar"><i style="width:${(solvedIn(t) / t.problems.length) * 100}%"></i></div>
        <small class="why">${S.read[t.id] ? "✓ read · " : ""}${solvedIn(t)}/${t.problems.length} solved</small>
      </a>`).join("")}</div>`;
  renderSidebar();
}

function statusSelect(pid) {
  const v = statusOf(pid);
  return `<select class="status ${v}" data-pid="${esc(pid)}">${STATUSES.map(([k, l]) => `<option value="${k}" ${k === v ? "selected" : ""}>${l}</option>`).join("")}</select>`;
}

function viewTopic(id) {
  const t = topicOf(id);
  if (!t) return (location.hash = "#/");
  const read = !!S.read[id];
  const idx = TOPICS.indexOf(t);
  $("#main").innerHTML = `
    <h1>${idx + 1}. ${esc(t.title)}</h1>
    <p class="sub">${esc(t.blurb)}</p>
    <h2>Step 1 · Learn the pattern</h2>
    <div class="card">${t.theory}
      <h3>Template (runnable)</h3>
      <pre class="tpl">${esc(t.template)}</pre>
      <div class="row-actions">
        <a class="btn ghost" href="#/play/${t.id}">Dry-run this template</a>
        <button class="btn" id="markread">${read ? "✓ Marked as read (undo)" : "I've read this → unlock problems"}</button>
      </div>
    </div>
    <h2>Step 2 · Problem ladder</h2>
    ${read ? "" : `<div class="locked-note">🔒 Read the topic above and click <b>"I've read this"</b> to unlock the problems.</div>`}
    <ol class="ladder ${read ? "" : "locked"}">${t.problems.map((p) => `
      <li class="${statusOf(p.id)}">
        <div class="rung">${p.step}</div>
        <div>
          <a class="ptitle" href="${p.url}" target="_blank" rel="noopener">${esc(p.title)} ↗</a><span class="badge ${p.diff}">${p.diff}</span>
          <div class="why">${p.step === 1 ? "Start here. " : "Builds on #" + (p.step - 1) + ": "}${esc(p.why)}</div>
        </div>
        <div class="pactions">${statusSelect(p.id)}<a class="btn sm" href="#/problem/${p.id}">Practice</a></div>
      </li>`).join("")}</ol>
    ${idx < TOPICS.length - 1 ? `<p><a href="#/topic/${TOPICS[idx + 1].id}">Next topic: ${esc(TOPICS[idx + 1].title)} →</a></p>` : ""}`;
  $("#markread").onclick = () => { S.read[id] = !S.read[id]; save(); route(); };
  bindStatus();
  renderSidebar(id);
}

function bindStatus() {
  document.querySelectorAll("select.status").forEach((sel) => {
    sel.onchange = () => { S.status[sel.dataset.pid] = sel.value; save(); sel.className = "status " + sel.value; sel.closest("li")?.setAttribute("class", sel.value); renderSidebar(currentTopic); };
  });
}

let currentTopic = null;

function viewProblem(id) {
  const p = findProblem(id);
  if (!p) return (location.hash = "#/");
  const t = topicOf(p.topic);
  const prev = t.problems[p.step - 2], next = t.problems[p.step];
  $("#main").innerHTML = `
    <p><a href="#/topic/${t.id}">← ${esc(t.title)}</a></p>
    <h1>${p.step}. ${esc(p.title)} <span class="badge ${p.diff}">${p.diff}</span></h1>
    <div class="ws">
      <div>
        <div class="card">
          <div class="panel-title">Why this problem</div>
          <div>${prev ? `Follows <b>${esc(prev.title)}</b>: ` : ""}${esc(p.why)}</div>
          <div class="row-actions"><a class="btn" href="${p.url}" target="_blank" rel="noopener">Open on LeetCode ↗</a></div>
          <div class="panel-title" style="margin-top:16px">Submission status</div>
          ${statusSelect(p.id)}
          <div class="panel-title" style="margin-top:16px">Notes (approach, mistakes, complexity)</div>
          <textarea class="notes" id="notes" placeholder="Pattern used? What tripped you up?"></textarea>
        </div>
        <p style="margin-top:12px">${prev ? `<a href="#/problem/${prev.id}">← ${esc(prev.title)}</a>` : ""}
        ${prev && next ? " · " : ""}${next ? `<a href="#/problem/${next.id}">${esc(next.title)} →</a>` : ""}</p>
      </div>
      <div id="workspace"></div>
    </div>`;
  $("#notes").value = S.notes[id] || "";
  $("#notes").oninput = (e) => { S.notes[id] = e.target.value; save(); };
  bindStatus();
  const starter = p.starter || `# ${p.title}\n# Write your solution, add your own test call, then press "Dry run".\n\ndef solve():\n    pass\n\nprint(solve())\n`;
  mountWorkspace($("#workspace"), { key: id, starter });
  currentTopic = t.id;
  renderSidebar(t.id);
}

function viewPlay(topicId) {
  const t = topicOf(topicId);
  const starter = t ? t.template : `# Playground: write any Python and dry-run it\nnums = [3, 1, 2]\ntotal = 0\nfor x in nums:\n    total += x\nprint(total)\n`;
  $("#main").innerHTML = `<h1>Playground</h1><p class="sub">${t ? "Template from: " + esc(t.title) : "Free-form Python. Step through it line by line."}</p><div id="workspace"></div>`;
  mountWorkspace($("#workspace"), { key: "play/" + (topicId || "free"), starter, reset: true });
  renderSidebar(topicId);
}

// ---------- code workspace: editor + line-by-line dry run ----------
function mountWorkspace(root, { key, starter, reset }) {
  let code = reset ? starter : (S.code[key] ?? starter);
  let trace = null, i = 0, timer = null;

  root.innerHTML = `
    <div class="toolbar">
      <button class="btn" id="run">▶ Dry run</button>
      <button class="btn ghost" id="edit" hidden>✎ Edit code</button>
      <button class="btn ghost" id="restore">Reset code</button>
      <span class="stepinfo" id="status">Python • runs in your browser</span>
    </div>
    <textarea class="editor" id="editor" spellcheck="false"></textarea>
    <div id="debug" hidden>
      <div class="toolbar">
        <button class="btn sm ghost" id="first">⏮</button>
        <button class="btn sm ghost" id="back">◀ Back</button>
        <button class="btn sm" id="fwd">Step ▶</button>
        <button class="btn sm ghost" id="play">⏵ Auto</button>
        <input type="range" id="slider" min="0" value="0">
        <span class="stepinfo" id="stepinfo"></span>
      </div>
      <div class="codeview" id="codeview"></div>
      <div class="stackline" id="stackline"></div>
      <div class="dbg">
        <div><div class="panel-title">Variables (green = just changed)</div><table class="vars" id="vars"></table></div>
        <div><div class="panel-title">Output so far</div><pre class="out" id="out"></pre></div>
      </div>
    </div>
    <div id="finalout" hidden><div class="panel-title" style="margin-top:12px">Result</div><pre class="out" id="finalpre"></pre></div>`;

  const ed = $("#editor", root);
  ed.value = code;
  ed.oninput = () => { code = ed.value; if (!reset) { S.code[key] = code; save(); } };
  ed.onkeydown = (e) => { // Tab inserts 4 spaces
    if (e.key === "Tab") { e.preventDefault(); const s = ed.selectionStart; ed.setRangeText("    ", s, ed.selectionEnd, "end"); ed.oninput(); }
  };
  $("#restore", root).onclick = () => { ed.value = code = starter; ed.oninput(); showEdit(); };

  const setStatus = (m) => ($("#status", root).textContent = m);
  const stop = () => { clearInterval(timer); timer = null; $("#play", root).textContent = "⏵ Auto"; };
  const showEdit = () => { stop(); ed.hidden = false; $("#debug", root).hidden = true; $("#edit", root).hidden = true; $("#finalout", root).hidden = true; };

  $("#edit", root).onclick = showEdit;
  $("#run", root).onclick = async () => {
    stop();
    setStatus("Loading Python runtime (first run only)…");
    $("#run", root).disabled = true;
    try { trace = await traceCode(code); } catch (e) { setStatus(e.message); $("#run", root).disabled = false; return; }
    $("#run", root).disabled = false;
    setStatus(trace.steps.length + " steps recorded");
    const fin = $("#finalout", root);
    fin.hidden = false;
    $("#finalpre", root).className = "out" + (trace.error ? " err" : "");
    $("#finalpre", root).textContent = (trace.out || "") + (trace.error ? `\n${trace.error.msg}${trace.error.line ? " (line " + trace.error.line + ")" : ""}` : "") || "(no output)";
    if (!trace.steps.length) return;
    ed.hidden = true; $("#debug", root).hidden = false; $("#edit", root).hidden = false;
    $("#slider", root).max = trace.steps.length - 1;
    i = 0; draw();
  };

  function draw() {
    const st = trace.steps[i], prevVars = i > 0 ? trace.steps[i - 1].vars : {};
    const lines = code.split("\n");
    $("#codeview", root).innerHTML = lines.map((l, n) =>
      `<div class="ln ${n + 1 === st.line ? "cur" : ""}"><span>${n + 1}</span><span>${esc(l) || " "}</span></div>`).join("");
    const cur = $(".cur", $("#codeview", root));
    if (cur) cur.scrollIntoView({ block: "nearest" });
    const lastStep = i === trace.steps.length - 1;
    $("#stepinfo", root).textContent = `step ${i + 1}/${trace.steps.length} · line ${st.line}${st.event === "return" ? " (return)" : ""}`;
    $("#slider", root).value = i;
    $("#stackline", root).textContent = "Call stack: " + st.stack.join(" → ") + (st.ret != null ? `   returning ${st.ret}` : "");
    const entries = Object.entries(st.vars);
    $("#vars", root).innerHTML = entries.length
      ? entries.map(([k, v]) => `<tr class="${prevVars[k] !== v ? "chg" : ""}"><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")
      : `<tr><td colspan="2">(no variables yet)</td></tr>`;
    $("#out", root).textContent = trace.out.slice(0, st.out) || "";
    $("#fwd", root).disabled = lastStep; $("#back", root).disabled = i === 0;
    if (lastStep) stop();
  }
  const go = (n) => { i = Math.max(0, Math.min(trace.steps.length - 1, n)); draw(); };
  $("#fwd", root).onclick = () => go(i + 1);
  $("#back", root).onclick = () => go(i - 1);
  $("#first", root).onclick = () => go(0);
  $("#slider", root).oninput = (e) => go(+e.target.value);
  $("#play", root).onclick = () => {
    if (timer) return stop();
    if (i >= trace.steps.length - 1) go(0);
    $("#play", root).textContent = "⏸ Pause";
    timer = setInterval(() => go(i + 1), 600);
  };
  // keyboard: ← → step while the debugger is visible
  root.onkeydown = (e) => {
    if (!trace || $("#debug", root).hidden || e.target === ed || e.target.tagName === "TEXTAREA") return;
    if (e.key === "ArrowRight") go(i + 1); else if (e.key === "ArrowLeft") go(i - 1);
  };
  root.tabIndex = 0;
}

// ---------- router ----------
function route() {
  const [, kind, ...rest] = location.hash.split("/");
  const arg = decodeURIComponent(rest.join("/"));
  window.scrollTo(0, 0);
  if (kind === "topic") { currentTopic = arg; viewTopic(arg); }
  else if (kind === "problem") viewProblem(arg);
  else if (kind === "play") viewPlay(arg);
  else viewHome();
}
window.addEventListener("hashchange", route);
$("#reset").onclick = () => { if (confirm("Erase all progress, notes and saved code?")) { S = blank(); save(); route(); } };
route();

import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { LayoutGrid, Terminal, Sun, Moon, Menu, Check, Trash2, RefreshCw, PanelLeftClose, PanelLeftOpen, ClipboardList, LogIn, LogOut, ShieldCheck } from "lucide-react";
import { TOPICS, ALL_PROBLEMS } from "../data/curriculum";
import { useProgress, useTheme } from "../store";
import { Segments } from "./ui";
import SyncDialog, { useSync } from "./SyncDialog";
import { useAuth } from "../auth";

export default function Shell() {
  const { counts, data, topicSolved, reset } = useProgress();
  const { theme, toggle } = useTheme();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem("ladder-side") === "collapsed"; } catch { return false; } });
  const [desktop, setDesktop] = useState(() => matchMedia("(min-width: 861px)").matches);
  useEffect(() => {
    const m = matchMedia("(min-width: 861px)"), f = () => setDesktop(m.matches);
    m.addEventListener("change", f); return () => m.removeEventListener("change", f);
  }, []);
  useEffect(() => { try { localStorage.setItem("ladder-side", collapsed ? "collapsed" : "open"); } catch { /* ignore */ } }, [collapsed]);
  const student = user?.role === "student";
  const rail = collapsed && desktop;
  const syncApi = useSync();
  // silently re-sync on load when a username is saved and the last sync is over an hour old
  useEffect(() => {
    const lc = data.lc;
    if (user?.role !== "student" && lc.username && (!lc.syncedAt || Date.now() - lc.syncedAt > 3600_000)) syncApi.sync(lc.username);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  const pct = Math.round((counts.solved / ALL_PROBLEMS.length) * 100);

  return (
    <div className={"shell" + (rail ? " rail-mode" : "")}>
      <header className="mobilebar">
        <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={18} /></button>
        <Logo />
      </header>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={"side" + (open ? " open" : "") + (rail ? " rail" : "")}>
        <div className="side-head">
          <Link to="/" className="logo-link" aria-label="Ladder home" title="Overview"><Logo iconOnly={rail} /></Link>
          {desktop && <button className="icon-btn" onClick={() => setCollapsed((c) => !c)} aria-label={rail ? "Open sidebar" : "Close sidebar"} title={rail ? "Open sidebar" : "Close sidebar"}>
            {rail ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>}
        </div>
        {!rail && <>
        <nav className="side-nav">
          {student && <NavLink to="/assignments" className="nav-item"><ClipboardList size={16} />Assignments</NavLink>}
          {!student && <NavLink to="/" end className="nav-item"><LayoutGrid size={16} />Question bank</NavLink>}
          {!student && <NavLink to="/playground" className="nav-item"><Terminal size={16} />Playground</NavLink>}
          {user?.role === "admin" && <NavLink to="/admin" className="nav-item"><ShieldCheck size={16} />Admin console</NavLink>}
          {!user && <NavLink to="/login" className="nav-item"><LogIn size={16} />Sign in</NavLink>}
        </nav>

        {!student && <div className="side-label">Curriculum</div>}
        {!student && <nav className="side-topics">
          {TOPICS.map((t, n) => (
            <NavLink key={t.id} to={`/topic/${t.id}`} className={({ isActive }) => "topic-item" + (isActive || loc.pathname.includes("/problem/" + t.id) ? " active" : "")}>
              <span className="num tnum">{String(n + 1).padStart(2, "0")}</span>
              <span className="tname">{t.title}</span>
              {data.read[t.id] && <Check size={12} className="read-tick" aria-label="Read" />}
              <span className="tcount tnum">{topicSolved(t)}/{t.problems.length}</span>
              <Segments topic={t} className="segs-mini" />
            </NavLink>
          ))}
        </nav>}
        {student && <div className="grow" />}

        <div className="side-foot">
          {user && (
            <div className="acct">
              <span className="avatar" aria-hidden>{user.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
              <span className="acct-who"><b>{user.name}</b><small>{user.role === "admin" ? "Admin" : "Student"}</small></span>
              <button className="icon-btn" onClick={() => void logout()} aria-label="Sign out" title="Sign out"><LogOut size={15} /></button>
            </div>
          )}
          {!student && <button className="sync-btn" onClick={() => setSyncOpen(true)}>
            <RefreshCw size={14} className={syncApi.busy ? "spin" : ""} />
            <span>{data.lc.username ? `LeetCode · ${data.lc.username}` : "Sync LeetCode"}</span>
          </button>}
          {!student && <div className="overall">
            <div className="overall-row"><span>Overall</span><span className="tnum">{counts.solved}/{ALL_PROBLEMS.length} · {pct}%</span></div>
            <div className="bar"><i style={{ width: pct + "%" }} /></div>
          </div>}
          <div className="foot-actions">
            <button className="icon-btn" onClick={toggle} aria-label="Toggle theme" title="Toggle theme">{theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}</button>
            {!student && <button className="icon-btn" onClick={() => { if (confirm("Erase all progress, notes and saved code?")) reset(); }} aria-label="Reset progress" title="Reset progress"><Trash2 size={16} /></button>}
          </div>
        </div>
        </>}
      </aside>
      <main className="content"><Outlet /></main>
      {syncOpen && <SyncDialog onClose={() => setSyncOpen(false)} {...syncApi} />}
    </div>
  );
}

const Logo = ({ iconOnly }: { iconOnly?: boolean }) => (
  <div className="logo">
    <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden><rect width="32" height="32" rx="7" fill="currentColor" /><path d="M10 7v18M22 7v18M10 11h12M10 16h12M10 21h12" stroke="var(--bg)" strokeWidth="2.4" strokeLinecap="round" /></svg>
    {!iconOnly && <span>Ladder</span>}
  </div>
);

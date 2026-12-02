import { NavLink, Outlet, Link } from "react-router-dom";
import { LayoutDashboard, Users, ClipboardList, LogOut, Sun, Moon, BookOpen } from "lucide-react";
import { useAuth } from "../../auth";
import { useTheme } from "../../store";

export default function AdminShell() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  return (
    <div className="admin">
      <header className="admin-bar">
        <Link to="/admin" className="logo" aria-label="Admin home">
          <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden><rect width="32" height="32" rx="7" fill="currentColor" /><path d="M10 7v18M22 7v18M10 11h12M10 16h12M10 21h12" stroke="var(--bg)" strokeWidth="2.4" strokeLinecap="round" /></svg>
          <span>Ladder</span><em className="admin-tag">Admin</em>
        </Link>
        <nav className="admin-nav">
          <NavLink to="/admin" end><LayoutDashboard size={15} />Overview</NavLink>
          <NavLink to="/admin/people"><Users size={15} />Batches &amp; students</NavLink>
          <NavLink to="/admin/assignments"><ClipboardList size={15} />Assignments</NavLink>
        </nav>
        <div className="grow" />
        <Link to="/" className="btn btn-quiet sm"><BookOpen size={14} />Question bank</Link>
        <button className="icon-btn" onClick={toggle} aria-label="Toggle theme">{theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}</button>
        <span className="admin-user">{user?.email}</span>
        <button className="icon-btn" onClick={() => void logout()} aria-label="Sign out" title="Sign out"><LogOut size={16} /></button>
      </header>
      <main className="admin-main"><Outlet /></main>
    </div>
  );
}

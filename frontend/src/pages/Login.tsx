import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "../auth";

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const [email, setEmail] = useState(""), [password, setPassword] = useState("");
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false), [show, setShow] = useState(false);
  if (user) return <Navigate to={from ?? (user.role === "admin" ? "/admin" : "/assignments")} replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try { const u = await login(email.trim(), password); nav(from ?? (u.role === "admin" ? "/admin" : "/assignments"), { replace: true }); }
    catch (x) { setErr((x as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="logo auth-logo">
          <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden><rect width="32" height="32" rx="7" fill="currentColor" /><path d="M10 7v18M22 7v18M10 11h12M10 16h12M10 21h12" stroke="var(--bg)" strokeWidth="2.4" strokeLinecap="round" /></svg>
          <span>Ladder</span>
        </div>
        <h1>Sign in</h1>
        <p className="muted">Students see their batch's assignments. Admins manage batches and review submissions.</p>

        <form onSubmit={submit} className="auth-form">
          <label className="field"><span>Email</span>
            <input type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@school.com" required autoFocus />
          </label>
          <label className="field"><span className="label-row">Password<Link to="/forgot" className="forgot-link">Forgot password?</Link></span>
            <span className="pw-wrap">
              <input type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button type="button" className="icon-btn" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} title={show ? "Hide password" : "Show password"}>{show ? <EyeOff size={15} /> : <Eye size={15} />}</button>
            </span>
          </label>
          {err && <div className="form-err" role="alert">{err}</div>}
          <button className="btn btn-primary block" disabled={busy}>{busy && <Loader2 size={14} className="spin" />}Sign in</button>
        </form>

      </div>
    </div>
  );
}

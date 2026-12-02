import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { post } from "../lib/api";

export default function ForgotPassword() {
  const nav = useNavigate();
  const [email, setEmail] = useState(""), [code, setCode] = useState(""), [pw, setPw] = useState(""), [pw2, setPw2] = useState("");
  const [asked, setAsked] = useState(false), [done, setDone] = useState(false);
  const [err, setErr] = useState(""), [busy, setBusy] = useState<"" | "ask" | "reset">("");

  const ask = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setBusy("ask");
    try { await post("/api/forgot", { email: email.trim() }); setAsked(true); } catch (x) { setErr((x as Error).message); } finally { setBusy(""); }
  };
  const reset = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (pw !== pw2) { setErr("The two passwords don't match."); return; }
    setBusy("reset");
    try { await post("/api/reset", { email: email.trim(), code, password: pw }); setDone(true); setTimeout(() => nav("/login", { replace: true }), 1800); }
    catch (x) { setErr((x as Error).message); } finally { setBusy(""); }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/login" className="auth-back"><ArrowLeft size={14} />Back to sign in</Link>
        <h1>Reset your password</h1>
        {done ? (
          <div className="form-ok" role="status"><CheckCircle2 size={16} />Password changed. Taking you to sign in…</div>
        ) : (
          <>
            <p className="muted">Your instructor gives you a one-time code. It works for 30 minutes.</p>

            <form onSubmit={ask} className="auth-form">
              <div className="step-title"><span>1</span>Ask for a code</div>
              <label className="field"><span>Your email</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} required /></label>
              <button className="btn block" disabled={!!busy || !email.trim()}>{busy === "ask" && <Loader2 size={14} className="spin" />}Send request to my instructor</button>
              {asked && <div className="form-ok" role="status"><CheckCircle2 size={15} />If that email belongs to a student, your instructor can now see the request. Ask them for the code, then fill in step 2.</div>}
            </form>

            <form onSubmit={reset} className="auth-form step-2">
              <div className="step-title"><span>2</span>Enter the code</div>
              <label className="field"><span>Code from your instructor</span><input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoComplete="one-time-code" spellCheck={false} placeholder="ABCD-2345" className="code-input" required /></label>
              <label className="field"><span>New password</span><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" minLength={6} placeholder="At least 6 characters" required /></label>
              <label className="field"><span>Repeat new password</span><input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" required /></label>
              {err && <div className="form-err" role="alert">{err}</div>}
              <button className="btn btn-primary block" disabled={!!busy || !email.trim() || !code.trim() || !pw}>{busy === "reset" && <Loader2 size={14} className="spin" />}Change password</button>
            </form>
            <p className="hint-sm">Admin accounts can't be reset here. Whoever runs the server can do it with <code>npm run reset-password -- email newpassword</code>.</p>
          </>
        )}
      </div>
    </div>
  );
}

"use client";

import { FormEvent, useState } from "react";
import { Church, Camera, LockKeyhole, Eye, EyeOff, ArrowRight } from "lucide-react";
import Link from "next/link";

export default function MediaLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to sign in.");
      if (!["media", "super_admin", "administrator"].includes(data.role)) {
        await fetch("/api/admin/logout", { method: "POST" });
        throw new Error("This account is not authorised for the Media Department.");
      }
      window.location.href = "/media";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mediaAuthPage">
      <div className="mediaAuthGlow" aria-hidden="true" />
      <section className="mediaAuthCard">
        <Link className="mediaAuthBrand" href="/">
          <span className="mediaAuthMark"><Church size={27} strokeWidth={1.6} /></span>
          <span><strong>GOSHEN</strong><small>ADENTA MINISTRIES</small></span>
        </Link>

        <div className="mediaAuthEyebrow"><span><Camera size={14} /></span> MEDIA DEPARTMENT</div>
        <div className="mediaAuthHeading">
          <p className="mediaAuthKicker">SERVE BEHIND THE SCENES</p>
          <h1>Media <em>workspace.</em></h1>
          <p className="mediaAuthIntro">Sign in to publish church photographs, manage the livestream and operate scripture projection.</p>
        </div>

        <form className="mediaAuthForm" onSubmit={submit}>
          <label htmlFor="media-email">Email address</label>
          <input id="media-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="Your department email" />
          <label htmlFor="media-password">Password</label>
          <div className="mediaPasswordField">
            <input id="media-password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="Your password" />
            <button type="button" className="mediaPasswordToggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {error && <div className="mediaAuthError" role="alert">{error}</div>}
          <button className="mediaAuthSubmit" type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign in to Media"} <ArrowRight size={17} />
          </button>
        </form>

        <div className="mediaAuthFooter"><LockKeyhole size={14} /> Authorised Media Department personnel only</div>
        <Link className="mediaAuthReturn" href="/">Return to website</Link>
      </section>
      <div className="mediaAuthCopyright">GOSHEN ADENTA MINISTRIES <span>•</span> ADENTA, GHANA</div>
    </main>
  );
}
